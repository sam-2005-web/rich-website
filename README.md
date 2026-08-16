# The Photo Genius Creative Studios Website

A portfolio website for a photography studio with a gallery, service sections, about text, contact actions, and an admin gallery manager.

## What this project includes

- `index.html` — main website markup and admin UI panel.
- `styles.css` — design, layout, and responsive styling.
- `script.js` — front-end logic for gallery rendering, filters, lightbox, contact actions, and admin interactions.
- `data.json` — persistent site content for the gallery and About section.
- `app.py` — Python backend with admin authentication and content storage.
- `server.js` — alternative Node/Express backend for content delivery.
- `package.json` — Node dependency metadata.
- `requirements.txt` — notes that Python standard library is used.

## Key features

- Responsive gallery with category filtering.
- Lightbox-style image preview.
- Contact section that opens WhatsApp with a prefilled message.
- Admin panel to add gallery photos, delete items, and update the About text.
- Content persisted in `data.json`.

## Admin password setup

The admin password is configured the first time you open the admin panel from the website.

- When you click `Manage Gallery` for the first time, the site asks you to set a new admin password.
- That password is stored securely inside `data.json` as a hashed value.
- On future visits, clicking `Manage Gallery` will prompt you to enter the previously stored password.
- When you are signed in, the admin panel includes a `Reset Admin Password` button to update the password.
- If you need to force a reset without signing in, delete the `admin` section from `data.json` and reopen the site.

## Backend options

### Python backend (`app.py`)

This backend supports the full admin flow used by `script.js`:

- `GET /api/content` — fetch gallery and about data.
- `GET /api/admin/status` — determine whether an admin password has already been configured.
- `POST /api/admin/setup` — save a first-time admin password.
- `POST /api/admin/login` — authenticate with the stored admin password.
- `POST /api/admin/reset` — reset the admin password while signed in.
- `POST /api/about` — update the About section.
- `POST /api/gallery` — add a new gallery item.
- `DELETE /api/gallery/:id` — remove a gallery item.

The admin session is valid for one hour and uses a temporary token.

### Node backend (`server.js`)

This backend serves static files and supports content read/write, but it does not implement the admin authentication endpoints used by `script.js`.

So if you want the admin gallery manager to work as written, use `app.py` and set `ADMIN_PASSWORD`.

## Running the project

### With Python

1. Install Python 3.
2. Start the server:

```powershell
python app.py
```

3. Open `http://localhost:3000` in your browser.

4. Click `Manage Gallery` to set the admin password the first time.

### With Node

1. Install dependencies:

```powershell
npm install
```

2. Start the server:

```powershell
npm start
```

3. Open `http://localhost:3000`.

> Note: `server.js` does not implement the `/api/admin/login` route, so the admin login form will not work with the Node backend.

## Content storage

- `data.json` stores the gallery items and about text.
- New gallery uploads from the admin panel are stored as base64 data URIs in `data.json`.
- Existing gallery items reference files inside the `images/` folder.

## Notes

- The current admin sign-in flow is protected by the environment variable password only in the Python backend.
- If you want the app to run with the full admin experience, start `app.py` and make sure `ADMIN_PASSWORD` is set.
- If you use `server.js`, the gallery will still load, but admin actions are not authenticated or supported.
