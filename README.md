# glyphtiff

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fsolm0%2Fglyphtiff&project-name=glyphtiff&repository-name=glyphtiff)

An Astro digital-garden starter using React and Tailwind CSS.

## Local setup

```sh
nvm use
npm install
cp .env.example .env.local
npm run dev
```

Set both values in `.env.local` to absolute paths on your computer:

```dotenv
MARKDOWN_SOURCE_PATH=/absolute/path/to/your/markdown
IMAGE_SOURCE_PATH=/absolute/path/to/your/images
```

The home page recursively counts Markdown and image files from those folders at build time. `.env.local` is ignored by Git.

## Deployment

The button above copies `solm0/glyphtiff` into the deployer's Git provider account and connects the new repository to Vercel. Future pushes to the connected production branch trigger deployments automatically.

Vercel cannot read paths on a personal computer. In Vercel deployments, leave the local-path variables unset unless the source content is included in the repository or fetched from remote storage.
