# Dance Academy Website

This project contains a dance registration website with a Node.js backend (`server.js`) and a frontend registration page (`registration.html`).

## How it works

- The frontend sends registration data to `/api/registrations`.
- The backend saves registrations to `data/registrations.json`.
- The same server serves static files and handles API requests.

## Run locally

1. Open a terminal in the project folder.
2. Install dependencies: `npm install`
3. Start the server: `npm start`
4. Open `http://localhost:3000/` in your browser.

## Deploy on Render (recommended)

1. Create a GitHub repository and push this project.
2. Sign in to https://render.com.
3. Create a new `Web Service`.
4. Connect Render to your GitHub account.
5. Select this repository.
6. Set the build command to `npm install`.
7. Set the start command to `npm start`.
8. Deploy.

> Note: This local environment does not have Git installed, so remote pushing from here is not possible. You must install Git on your PC, create a GitHub repo, and push this folder yourself.

## Heroku deploy (alternative)

1. Create a Heroku account at https://heroku.com
2. Install the Heroku CLI and login.
3. In the project folder, run `heroku create`
4. Run `git push heroku main`
5. Heroku will use `Procfile` and `npm start`.

## Notes

- Do not host this project on a static-only host like GitHub Pages or Netlify without a backend server.
- If you want to host frontend and backend separately, update `script.js` to use your backend full URL.
