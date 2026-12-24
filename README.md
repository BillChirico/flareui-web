# FlareUI Web

A website for the [FlareUI addon](https://github.com/malkkav/FlareUI) and a public profile gallery for World of Warcraft: Forever. Visitors can browse and copy profiles. Players who sign in with Discord can publish a FlareUI export, attach a screenshot, and edit or delete their own submissions.

The homepage lists [iTell](https://www.curseforge.com/wow/addons/itell) as an optional whisper addon below the FlareUI setup steps. The [iTell logo](https://github.com/BillChirico/iTell/blob/main/media/Logo.png) and [whisper preview GIF](https://github.com/BillChirico/iTell/blob/main/docs/listing/sidebar-whispers.gif) are served locally under the [MIT license](LICENSE). The preview shows the first frame until hover or manual playback. With reduced motion enabled, only **Play full preview** starts the animation.

## Run locally

Use Node.js 24 or newer. The site uses Node’s built-in HTTP server, SQLite, and test runner. There are no packages to install.

```sh
npm start
```

Open [http://localhost:3000](http://localhost:3000). The database is created at `data/flareui.sqlite` on first start. Use `npm run dev` to restart on server code changes.

## Enable Discord sign-in

1. Create or select a web application in the [Discord Developer Portal](https://discord.com/developers/applications).
2. Add `http://localhost:3000/auth/discord/callback` under OAuth2 redirects. The redirect must match the address used to open the site, including its host and port.
3. Copy `.env.example` to `.env` and set `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET` using the application's OAuth2 settings. Restart the site.

The Discord authorization flow requests the `identify` scope. When both credentials are blank, visitors can still read the site and use the public gallery.

## Site names and moderation

Members choose a site name before they share a profile. The site never shows their Discord name. Site names are unique, and names such as `Malkkav` and `FlareUI` are reserved for moderators.

Set `ADMIN_DISCORD_IDS` to the Discord user IDs of the moderators, separated by commas. Moderators get a **Moderation** link in the header, where they can review reports and lift bans. On any profile they can delete it, or ban its author, which also permanently deletes everything that author has shared.

Members can share 5 new profiles in 24 hours and 30 in total. Change `profileLimits` in `src/community.js` to adjust this. Moderators have no limit.

## Profile sharing

In WoW: Forever, open `/fui` and choose **Profiles**, then **Export** under **Share Profile**. Publish the complete `FlareUI1:` string at `/profiles/new`. To use a shared profile, copy its import code and choose **Import** in the same section in game.

Optionally choose or enter the in-game resolution used for the setup. It appears on the gallery card and profile page. Search for dimensions such as `2560x1440` to find matching setups.

To include Blizzard’s bars and frames, use **Esc → Edit Mode → Layout → Share → Copy to Clipboard** and paste the result into the optional **Blizzard Edit Mode export code** field. Visitors can copy this code separately and use **Esc → Edit Mode → Layout → Import**. Clear the field when editing to remove the layout.

The site validates the native FlareUI export envelope and checks the numeric header and `UIParent` anchor of an optional Edit Mode code. Screenshots are optional and support PNG, JPEG, and WebP up to 2 MiB. Profiles and screenshots persist in SQLite along with Discord sign-in sessions. Discord access tokens are used to look up account identity during sign-in and are kept out of the database.

## Deployment

Run the app on a Node host with a persistent volume. Set `APP_ORIGIN` to the public HTTPS origin and add its exact `/auth/discord/callback` URL to the Discord application. Redirect other hostnames to that origin at the proxy. Set `HOST=0.0.0.0` for a container and point `DATABASE_PATH` to the mounted volume. Use one application instance per database volume. Include the SQLite database in the host’s backups.

## Checks

```sh
npm test
```

Tests use temporary SQLite databases, loopback HTTP, and a simulated Discord provider. Validating production sign-in requires your Discord application and callback URL.

Flare artwork is by Clari Turela. In-game imagery is drawn from the FlareUI addon's tour assets and [CurseForge gallery](https://www.curseforge.com/wow/addons/flareui/gallery). Hover previews are animated WebP excerpts of the gallery GIFs. The slideshow uses captures by Malkkav and the before and after GIF from the gallery. The Action Bars, Chat, and Damage Meter stills are cut from captures by Malkkav. `social.webp` is the picture shown when a link to the site is shared. Marcellus is distributed under the [SIL Open Font License](public/assets/font-license.txt).
