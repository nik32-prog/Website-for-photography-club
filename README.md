# Website-for-photography-club
developing a website for a photography club

## GitHub Pages chat

The site is static and can be deployed from the repository root with GitHub
Pages. Its floating chat button uses the public `ntfy.sh` relay directly, so
there is no server to deploy and neither the site owner nor visitors need
accounts. The chat topic and every message are public; anyone who can view the
page can inspect the topic, read messages, and post. Do not use it for private
or admin-only conversations.

The topic is configured in `config.js`. If you change it, use a unique value
containing only letters, numbers, underscores, and hyphens. Topic uniqueness
prevents collisions; it is not access control. The relay may cache messages
temporarily, so chat history is not permanent.
