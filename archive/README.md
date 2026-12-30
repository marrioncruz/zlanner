# Zlanner (website)

Zlanner is a planner that ends the year as a zine. This folder is the whole website: `index.html` plus its scripts, fonts and pictures. It needs no build step, no server code and no account.

## What's in it
- **Front page:** the masthead, your year so far, and the year dial. Each ring is one of the 12 areas of life, each slice is a month. Rings fill in as you tick areas on your daily pages; a gold star marks each month's area of the month. Turn the dial by dragging, tapping a month, the arrow keys, or Play the year.
- **Menu:** Plan the year (year at a glance, goals, the 12 areas, vision wall, who I am, before 2027), Write (today, this week, this month, habits and mood, money), Make (projects, business, the zine, cover) and Tools (back up and move).
- **The zine:** everything you put in a "For the zine" box, plus photos and area pages, becomes the year-end zine. It downloads as a PDF.

## Where your entries are saved
Everything you type, tick and upload saves in the browser you use, on that device. Writing goes in the browser's local storage and photos in its IndexedDB. Nothing is sent anywhere, and it does not sync between devices.

Use **Back up and move** in the menu to download one file with every page and photo. Load that file in another browser or on another device to carry on there. Clearing your browser's site data erases what's saved, so back up now and then.

## Put it online for free with GitHub Pages
1. Sign in to GitHub and create a new repository, for example `zlanner`. On a free account it has to be **Public** for Pages.
2. Open the repository, choose **Add file > Upload files**, and drag in everything in this folder: `index.html`, `app.js`, `shell.js`, `zine.js`, `jspdf.js`, the three `.woff2` font files and the pictures (`cover.jpg`, `p0.jpg` to `p6.jpg`, `zcover.jpg`, `zicon.png`). Everything sits side by side, with no folders. Commit to the `main` branch.
   - `.nojekyll` is a hidden file. On a Mac, press Cmd+Shift+. in Finder to show it. If it won't upload, create it in GitHub with **Add file > Create new file**, name it `.nojekyll`, leave it empty and commit.
3. In the repository, open **Settings > Pages**. Under "Build and deployment", choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
4. After a minute or two, the site is at `https://YOUR-USERNAME.github.io/zlanner/`.

Anyone with that address can open the empty planner, because the repository is public. They can't see your entries, because those stay in your own browser.

## Update the site later
Upload the changed files to the same repository with **Add file > Upload files**; files with the same name are replaced. Pages republishes in a minute or two. Your entries stay put, because they live in your browser, not in the files.

## On your phone
Open the address in Safari, tap Share, then **Add to Home Screen**. It opens like an app with the gold Z icon. Entries saved on the phone stay on the phone; use Back up and move to bring them across.

## Use it without hosting
Double-click `index.html` to open it in a browser. Everything works the same, but entries saved this way are separate from the ones on the hosted site.
