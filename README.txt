Mycelium frontend, V13.8
======================

A static site. No build step. Put this folder on any static host
(GitHub Pages works as it is) and open index.html.

Files
  index.html      the home page
  install.html    "What the command does": every step of the one line, and the terms
  site.css        all styles, with the fonts inside
  site-config.js  the settings: which network the site points at, the Telegram link and the YouTube channel link
  site.js         the join line, the network's link, their copy buttons, the Mac / Windows switch, the Telegram and YouTube links
  network.js      the animated scenes (first screen, what Mycelium is, the compute story, the experimental task, vision and roadmap)
  terminal.js     the terminal animation in the join steps

How the home page is arranged
  The first screen, and below it one section at a time, picked from a row of six buttons:
    1  What is Mycelium and why do we need it?   nature's collaboration network, then why complex goals need more compute
    2  Our goal                                 decentralized AI and community ownership
    3  Experimental task                         the YouTube channel task, then how to join
    4  Roadmap
    5  FAQ
    6  Join our group                            the Telegram group, and asking for an invite
  Sections stay open until you choose another. Select the tabs or use the arrow keys.
  The compute story plays once as it comes into view. You can pause, seek, and replay it.
  With reduced motion enabled the story starts on its result.
  A link can open a part directly: index.html#idea, #why, #vision, #how, #join, #roadmap, #task-one, #karma, #host, #model, #faq, #community.

To change the network
  Edit "network" in site-config.js (owner/name on GitHub).
  The join line, the link in the optional join step and the terminal animation follow it.

To set the Telegram group
  Put its invite link in "telegram" in site-config.js, such as https://t.me/your_group.
  Every Telegram link and button on both pages follows it.
  While it is empty, those links lead to the Join our group section, and the button there says the link is coming.

To set the YouTube channel of the experimental task
  Put its address in "youtube" in site-config.js, such as https://www.youtube.com/@your_channel.
  While it is empty, the link "See the channel on YouTube" says the link is coming.

Changes in V13.8
  The homepage features the H3 golden chanterelle with “Common goal” inside
  the cap and a faint translucent ground beneath the four stationary agents.

Changes in V13.7
  H1. Stationary agents grow one golden mushroom, then sustain it indefinitely.
  Our goal. A separate section on the work behind a community-owned model.
  The roadmap. Choose any of the four steps, or play them once with Play steps.
  Longer explanations and example commands are in expandable sections.
  The header reads “Open source research pilot” on both pages.

Changes in V13.6
  H3. Four agents grow a network and a golden chanterelle on the first screen.
  C1. A sapling shows how three more agents help one agent sustain the goal.
  The compute scene retains its play, seek and replay controls.

Changes in V13.5
  A single sapling shows why a network can support a goal one agent cannot.
  The home page keeps the four agents, shared fruit and Karma animation.
  The five section tabs start below the first screen.

Changes in V13.4
  A fixed fruit tree and captions beside the gold agent replace the growing tree and bottom strip.
  A short interactive story shows how the network shares a growing workload.
  The mushroom appears in the header, favicon and Telegram scene.
  The five section tabs are now manual. The roadmap retains its own controls.

What changed from V12
  First screen: four buttons (what Karma tokens are, what the experimental task is, how to join it, why Mycelium).
  Each opens its section at the right part. "Karma tokens" keeps its gold letters and sheen, and is no longer a link.
  The long page is gone: below the first screen there is a row of section buttons, and one section is shown at a time.
  Inside the sections each animation is smaller and stands beside its text, on alternate sides.
  The join steps, the roadmap and the questions are as they were.
  The experimental task has a short description and a link to its YouTube channel.
  The closing block is now the section "Join our group".
  At the end of each section a "Next" button opens the following one.

Earlier versions
  V12: Karma tokens as gold letters; new buttons; one picture for the explanation, with labels said both ways
       ("a shorter pathway / a better thinking strategy"); an optional join step for asking the network questions.
  V11: the explanation as five moves; complexity and compute as two forces; the terminal drawn the way a terminal draws;
       the roadmap shows where the project stands today; Telegram links.

Notes
  All animations are illustrations: the names and numbers in them are invented.
  With "reduce motion" turned on, each animation shows one still frame.
  Each scene only runs while it is on screen, and starts from its beginning when its section opens.
  Without scripts, all five sections are shown one below the other.
  Fonts: Geist, Geist Mono and Cormorant Garamond Italic, all under the SIL Open Font License.


Globe artwork
The land dots are sampled from Natural Earth land data via world-atlas 2.0.2.
Connections are illustrative. They do not represent live network traffic.

Copyright 2013-2019 Michael Bostock

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.
