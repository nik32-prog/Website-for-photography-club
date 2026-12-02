# Website-for-photography-club

The site and its chat run as static files on GitHub Pages; no separate server
or hosting account is needed. The chat bubble asks for a password before
showing messages and subscribing to the chat.

The password is Base64-encoded in `main.js` as a casual deterrent for regular
visitors. This is not real security: anyone can inspect the public JavaScript,
decode the password, or bypass the browser check. The chat uses the public
`ntfy.sh` relay, and its topic is visible in `config.js`, so anyone who finds
the topic can read or publish messages directly. Do not use this chat for
private or sensitive content.

Enable GitHub Pages for the repository root to publish the site. Messages are
cached temporarily by the relay.
