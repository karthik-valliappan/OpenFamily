# OpenFamily Writing desk

## What to try

1. **Our Journey > Add Memory > Writing desk:** start with notes or choose reflection questions to get started. Choose a language, preview, edit and select **Use draft**. Saving the memory is a separate action.
2. **Seal New Capsule > Writing desk:** work on an unsaved letter. The desk never fetches sealed messages. A name in the recipient field is not sent unless the writer includes it in the notes.
3. **Family yearbook > Write an introduction:** select shared memories for that year. Nothing is preselected. Review the assembled dates, titles and stories. The introduction is printed with that year's book; it is not a permanent database record. The choices affect the introduction, not which shared stories print.
4. **Translate:** when Bedrock is available, choose an output language for existing draft text. Local templates provide structure and questions, not translation.

The signed-out demo only offers on-device templates. Signed-in writers start in local mode too. If the server has no model configuration, local mode stays available and the Bedrock button is disabled.

## Request and privacy boundaries

- The browser checks `GET /api/storytelling` for configuration, not proof of model access. No notes are sent by that check.
- For cloud generation, writers review up to 5,000 characters and explicitly consent. Changing the text, source selection, task or language resets consent. The API verifies the current session via the Amplify Data API and calls `reserve_storytelling_request` with the selected family ID.
- Only active family admins and adult members can reserve a slot. The cap is ten attempts per user per UTC day across all families, including failed model calls. The database stores user ID, UTC day and slot number, not draft content. There is no automated usage-row retention job.
- Only reviewed text and fixed writing instructions go to Bedrock. Family IDs and authentication information are not included in model prompts. No finance data, Vault documents, chat history or stored letters are retrieved by the endpoint. Whatever a writer puts in the text box **is** included. Check AWS logging and regional processing policies before using personal data.
- Output is plain text. The app rejects incomplete responses, limits generation to 1,400 tokens and sets a 25-second inference timeout. Check facts and translations before using a draft. No automatic retries or database writes of model output.

## Local checks (Node 24 and Docker)

```sh
npm test
npm run lint
npm run build:amplify
aws amplifygen3 local run
```

Use `aws amplifygen3 local run --gui-port 15432` if the default console port is reserved. In another terminal, `npm run test:family-local` creates synthetic local users and families and tests role checks and concurrent usage limits. Tests substitute a fake model transport, not live inference. Test data remains local for inspection.

`npm run build` builds the frontend. `npm run build:amplify` builds and packages both the static frontend and Node API in `.amplify/`. A static-only host cannot run the Bedrock route.

## Optional preview activation

This is a **separate, billable cloud step**. No model is selected by default. Use a Bedrock model or inference profile that supports Converse, system prompts, temperature and all chosen languages. Review pricing, data residency, potential Marketplace subscriptions and access first. A per-account quota is not an overall spend limit. Gate preview access and set billing alerts before inviting testers.

With the correct AWS profile and region selected, verify the app and inspect integrations. If no Bedrock integration exists, set `MODEL_ARN` to the approved foundation model or inference profile ARN. Use the unprefixed integration variables. Do not create a duplicate integration.

```sh
aws amplifygen3 app list
aws amplifygen3 integration list
aws amplifygen3 integration connect bedrock --name family_writing --app openfamily --env preview --arn "$MODEL_ARN"
aws amplifygen3 integration get --name family_writing
aws amplifygen3 deploy -e preview
```

The pinned integration supplies `BEDROCK_REGION` and `BEDROCK_MODEL_ID`. An existing unpinned integration needs a server-side `AI_MODEL_ID` instead. The API also requires Amplify's backend URL and publishable key. Never put model credentials into Vite variables. Use the preview URL from the deployment output, sign in with a synthetic writer account, and verify the full review flow and supported languages before considering production. Removing the model configuration and redeploying restores local-only operation.
