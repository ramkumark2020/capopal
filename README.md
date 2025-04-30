# Getting Started

Welcome to your new project.

It contains these folders and files, following our recommended project layout:

File or Folder | Purpose
---------|----------
`app/` | content for UI frontends goes here
`db/` | your domain models and data go here
`srv/` | your service models and code go here
`package.json` | project metadata and configuration
`readme.md` | this getting started guide

## Debugging
add this in .vscode configuration
  {
      "command": "cds-tsx watch --profile hybrid",
      "name": "cds-tsx run hybrid local",
      "request": "launch",
      "type": "node-terminal",
      "skipFiles": [
        "<node_internals>/**"
      ]
    },
## login to cf
npm run cf-login

## deploy

DEV: npm run deploy:dev
QAS : npm run deploy:qas
PROD : npm run deploy:prod

## Learn More

Learn more at https://cap.cloud.sap/docs/get-started/.
