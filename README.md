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

`npm run dev` and `npm run build` first optimize every supported image from `IMAGE_SOURCE_PATH` into WebP files in `public/gallery`, then create `public/gallery-manifest.json`.

Commit the generated `public/gallery` directory and `public/gallery-manifest.json` whenever the local image source changes. The Vercel build uses these committed static files and does not run the local gallery preparation step. If `IMAGE_SOURCE_PATH` is missing while preparing the gallery locally, the command logs the configuration error and stops.

## Deployment

The button above copies `solm0/glyphtiff` into the deployer's Git provider account and connects the new repository to Vercel. Future pushes to the connected production branch trigger deployments automatically.