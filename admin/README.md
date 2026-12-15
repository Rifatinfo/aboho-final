# ABaha Admin Portal

The newsroom's CMS. It manages everything the public site (`abaha-client`) shows,
through the Express API (`abaha-server`). Every page lives under `/admin`.

## First-time setup

1. **Database** (in `abaha-server`). Run all three. Until the import has run, the
   site's sections have no content to show.

   ```bash
   npm run db:deploy            # adds the CMS tables; existing tables are kept
   npm run db:seed              # admin account, 22 categories, pages, routes, sections, menus
   npm run cms:import-content   # copies the site's original content into the CMS
   ```

   `db:seed` needs `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `abaha-server/.env`.
   `db:seed` and `cms:import-content` can be run again: existing items are left alone.

2. **Environment** (all optional, shown with local values)

   | File                    | Variable                  | Value                                                        |
   | ----------------------- | ------------------------- | ------------------------------------------------------------ |
   | `abaha-server/.env`     | `ADMIN_URL`               | `http://localhost:3001` (used in password-reset links)       |
   | `abaha-server/.env`     | `FRONTEND_REVALIDATE_URL` | `http://localhost:3000/api/revalidate`                       |
   | `abaha-server/.env`     | `REVALIDATE_SECRET`       | a long random string                                         |
   | `abaha-client/.env.local` | `REVALIDATE_SECRET`     | the same string                                              |
   | `admin/.env.local`      | see `.env.example`        | API, image and website addresses                             |

   With the revalidate settings, changes reach the site immediately. Without them
   they take about 30 seconds. `CLIENT_URL` in `abaha-server/.env` must include this
   app's address.

3. **Run** `npm run dev` in `abaha-server` (5000), `abaha-client` (3000) and
   `admin` (3001), then open <http://localhost:3001/admin/login>.

## Publishing

**Create content** → choose the type → category (and subcategory) → write → choose
where it appears (page, route, section) → preview → save a draft, schedule or
publish. The editor only offers places where that type of content can appear.

Sections fill in one of three ways:

- **Manual**: only what editors place there.
- **Hybrid**: placed items first, then the newest matching content.
- **Automatic**: the newest matching content.

## Roles

Administrator, Editor and Content Manager. Permissions for the last two are set
under **Roles**. The API checks every request, whatever this app shows. Site
readers (`USER`) cannot sign in here.

There is no email service: when someone forgets their password, an administrator
creates a reset link under **Users** and sends it to them.

## Google sign-in

1. Google Cloud Console → **APIs & Services → Credentials → OAuth client ID → Web
   application**, with the redirect URI
   `http://localhost:5000/api/v1/auth/google/callback` (your API domain in production).
2. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `abaha-server/.env` and
   restart the API.

Only existing, active staff accounts can sign in this way, matched by verified email.

## For developers

- Content types, their fields and validation: `abaha-server/src/app/modules/content/content-types.ts`
- Pages, routes and sections: `abaha-server/src/app/modules/structure/site-structure.ts`.
  A new page also needs a route in `abaha-client`.
- The site falls back to its built-in content when the API cannot be reached.
