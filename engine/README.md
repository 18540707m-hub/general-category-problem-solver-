# Alleluia Reasoning Studio

This standalone app shares the Visual Library repository and deployment. Visit the engine/ path. The GitHub Pages workflow supplies Three.js 0.170.0. To run locally copy that release’s build/three.module.js into engine/ and serve the folder via HTTP. Run node --test engine/core.test.mjs.

## First study

Try the fictional example or describe a problem. Local drafts connect clauses in order of mention. For an LLM draft, review the prompt and either use an external chat and paste JSON or load Puter's SDK, sign in and explicitly send. Usage can cost money. No API key is shipped. Close cancels display of late replies, but does not recall a sent request.

Review nodes, arrows, evidence, and status. The Reported check verifies only that a quote occurs in the account. The user confirms a representation of their own understanding. Arrows freely generate paths with identities. No causal inference or equality of distinct paths is automatic. Use Deepen after confirmation for alternate views. Saved alternatives are attached to the original visit and do not inflate mention counts.

Timeline matches visits only inside the same user-selected case. Importance and feelings are self-reports. Repeated relation labels are prompts for inquiry. Neither agreement nor inconsistency proves whether events occurred.

## Privacy

Cases and editable instructions use browser localStorage without encryption. Other scripts on this origin can access storage. Connecting Puter loads third-party code in the page. Review the exact prompt, avoid identifying details and only include previous entries if appropriate. This is an early prototype. Use fictional examples for sensitive settings. No API endpoint records cases. Export produces a readable JSON snapshot. Erasing local history cannot erase copies already exported or shared.

## Staged studio

The public Pages app at /engine/ and the private studio both start with a description, then a reading the user can correct, a revisable graph, and a separate investigation after confirmation. With no server key, Begin uses the local workflow. Use ChatGPT offers a manual exchange. Puter is optional on Pages only. History can be transferred manually using Export and Import. Imported cases append without replacing existing cases.

The direct OpenAI route runs only on the owner-private ChatGPT Site. server.mjs uses the Sites-managed identity header, requires matching Origin for JSON posts, and calls the Responses API with strict schemas for reading and modeling. The Worker expects OPENAI_API_KEY from the secret store. Never expose this route on an unauthenticated origin or trust client-supplied identity headers. It is not copied into the Pages artifact. Public and private deployments are separate and require separate publishing. Run node --test engine/core.test.mjs engine/server.test.mjs for the rule and endpoint tests.
