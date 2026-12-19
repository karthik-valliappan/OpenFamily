# Private S3 storage for Our Vault

The signed-in Vault stores metadata in Amplify PostgreSQL. With an S3 integration, new files use S3 (20 MiB per PDF, PNG or JPEG). Without one, the UI explicitly identifies the 2 MiB inline database option. An upload error never silently switches storage. Existing inline files and reference-only entries need no conversion.

## Local verification

Use Node 24, Python 3.11+ and the local Amplify stack. With `aws amplifygen3 local run` running, apply pending migrations using `aws amplifygen3 local migration apply`. In another terminal:

```sh
python -m venv .venv-s3-test
# Windows Git Bash; on macOS/Linux use .venv-s3-test/bin/python instead.
.venv-s3-test/Scripts/python.exe -m pip install "moto[server,s3]==5.2.3"
npm run test:vault-local
npm run test:family-local
npm test
npm run lint
npm run build:amplify
```

Set `MOTO_PYTHON` if using an existing Python environment. The Vault test starts an in-memory Moto S3 server on loopback and uses synthetic accounts on the local Amplify backend. It does not use cloud credentials. The emulator exits after the test; synthetic accounts and families remain in local Amplify. The test checks signed URL parameters and local transfers, not AWS enforcement of signatures, IAM, encryption, browser CORS or pricing.

## Connect preview only

Use a dedicated, empty, general-purpose bucket in the app region. Keep preview and production buckets separate. Amplify's S3 integration grants bucket-wide ListBucket, GetObject, PutObject and DeleteObject to server compute. Keep all four **Block Public Access** settings on, use **Bucket owner enforced** (no ACLs), enforce HTTPS with a bucket policy denying `aws:SecureTransport=false`, and verify default encryption (SSE-S3, or provide the necessary KMS permissions). Do not enable public website hosting or public reads.

Set a lifecycle rule to expire `incoming/` after one day for abandoned uploads. Do not expire `vault/`. On versioned buckets, delete markers do not erase prior versions; choose noncurrent version retention separately. Review logging settings to keep signed URLs and query strings out of logs.

Configure S3 CORS with the exact trusted preview origin returned by Amplify, not a wildcard. Add a local origin only for explicitly authorized live testing. Example S3 console JSON, replacing the placeholder:

```json
[
  {
    "AllowedOrigins": ["https://YOUR-PREVIEW-HOST"],
    "AllowedMethods": ["GET", "PUT"],
    "AllowedHeaders": ["content-type", "if-none-match", "cache-control", "pragma"],
    "MaxAgeSeconds": 300
  }
]
```

If using a content security policy, allow the bucket endpoint in `connect-src`. CORS does not grant object access. Check credentials, bucket controls and existing integrations before connecting. The following commands after the checks change AWS resources and require approval; `VAULT_BUCKET` must be the approved existing bucket name:

```sh
aws amplifygen3 app list
aws amplifygen3 integration list
aws s3api get-public-access-block --bucket "$VAULT_BUCKET"
aws s3api get-bucket-encryption --bucket "$VAULT_BUCKET"
aws s3api get-bucket-policy --bucket "$VAULT_BUCKET"
aws s3api get-bucket-cors --bucket "$VAULT_BUCKET"
aws amplifygen3 integration connect s3 --name family_vault --id "$VAULT_BUCKET" --app openfamily --env preview
aws amplifygen3 integration get --name family_vault
npm run build:amplify
aws amplifygen3 deploy -e preview
```

The unprefixed integration supplies `BUCKET_NAME` and `BUCKET_REGION` at runtime. No AWS credentials belong in frontend variables. Use the CLI's preview URL. Verify a synthetic photo and a PDF larger than 2 MiB in a browser, check sharing with a second test account, and verify cleanup before considering production.

## Transfer and recovery

- `POST /api/vault` uses the caller's Amplify token with the publishable key. The existing RLS policies enforce membership, visibility and author/admin permissions. PostgreSQL assigns an immutable random S3 ID, separate from user-editable filenames and legacy storage paths.
- The writer gets a five-minute, create-only PUT for `incoming/<family-id>/<s3-id>` with signed size and content type. The server checks the declared length, MIME and signature bytes, then copies the inspected ETag to `vault/<family-id>/<s3-id>` and removes staging. This is format checking, **not malware scanning**.
- A download requires an accessible ready row and uses a 60-second presigned GET. Treat URLs as temporary bearer credentials. Revoking membership prevents new links but cannot recall one already issued.
- Interrupted uploads remain marked incomplete. Remove the entry and retry. Deletion marks the row unavailable before removing both objects, then removes metadata. If storage removal fails, retry deletion. Direct database changes or family deletion outside the Vault can leave orphaned objects; reconcile them before retiring a bucket or deleting a family. Do not switch or disconnect a bucket while its documents are in use.
