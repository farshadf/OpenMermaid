# Only replace the temporary lock when hPanel root authentication is present.
DirectoryIndex index.html
Header always set Content-Security-Policy "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
RewriteCond %{HTTPS} !=on [OR]
RewriteCond %{HTTP_HOST} !^ops\.openmermaid\.org$ [NC]
RewriteRule ^ - [F,L]
RewriteRule ^\.well-known/acme-challenge/[A-Za-z0-9_-]+$ - [L]
RewriteRule ^$ /index.html [L]
RewriteRule ^(index\.html|panel\.css|panel\.js|status\.json)$ - [L]
RewriteRule ^ - [F,L]
