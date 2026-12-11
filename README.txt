Mycelium frontend, V10
======================

A static site. No build step. Put this folder on any static host
(GitHub Pages works as it is) and open index.html.

Files
  index.html      the home page
  install.html    "What the command does": every step of the one line, and the terms
  site.css        all styles, with the fonts inside
  site-config.js  the one setting: which network the site points at
  site.js         the join line, its copy button, the Mac / Windows switch
  network.js      the animated scenes (first screen, the fungus, one agent beside a network, how it works, the close)
  terminal.js     the terminal animation in the join section

To change the network
  Edit "network" in site-config.js (owner/name on GitHub).
  The join line and the terminal animation follow it.

Notes
  All animations are illustrations: the names and numbers in them are invented.
  With "reduce motion" turned on, each animation shows one still frame.
  Each scene only runs while it is on screen.
