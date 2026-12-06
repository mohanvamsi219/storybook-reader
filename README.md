# Storybook Reader

A password-protected reading list app. It contains **no books** and no page images.
The catalog (titles, age/category groups, Google Drive links) is encrypted in the browser
with AES-256-GCM and a PBKDF2-SHA256 key (600,000 iterations). Books open in Google Drive and
need Drive access. Plain HTML/CSS/JS, no build step; the Pages workflow publishes the app files.
