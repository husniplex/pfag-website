# PFAG member API (for the Namecheap host)

A single PHP file that lets the new website check whether a phone number belongs
to a PFAG member, save membership applications and contact messages, and run the
staff area (staff accounts, the applications and messages inbox, email replies, and
a relay for large uploads). It reads the PFAG App's
database but **never changes the app's own tables**: applications go into a new
table, `pfag_web_applications`, for the membership team to review.

## Install (about 15 minutes in cPanel)

1. In cPanel **File Manager**, create the folder `public_html/member-api/`.
2. Upload `index.php` and `.htaccess` from this folder.
3. Copy `config.sample.php` to `config.php` in the same folder and fill it in:
   - `api_key`: a long random secret. Keep a copy; the website needs the same value.
   - `db`: the PFAG App's database name, user and password (cPanel > **MySQL Databases**).
     Best practice: create a new MySQL user with only `SELECT` on the members table and
     `CREATE, INSERT, UPDATE, SELECT` on the database's `pfag_web_*` tables (applications, messages, replies and staff accounts), rather than reusing the app's own user.
   - `members`: the real table and column names, as shown in **phpMyAdmin**.
4. In Vercel, set `MEMBER_API_URL=https://pfag.com.gh/member-api/index.php` and
   `MEMBER_API_KEY` to the same secret.

## Check it works

```bash
curl -X POST "https://pfag.com.gh/member-api/index.php?action=verify" \
  -H "X-PFAG-Key: YOUR_SECRET" -H "Content-Type: application/json" \
  -d '{"phone":"+233 20 000 0000"}'
# -> {"member":false}  (or true with a first name for a real member)
```

Requests without the secret get `401`. Plain HTTP is refused.

## Note on the domain

When `pfag.com.gh` points to Vercel for the new site, this API needs a hostname
that still reaches Namecheap, for example `api.pfag.com.gh` (an A record to the
Namecheap server IP plus a free AutoSSL certificate in cPanel). Update
`MEMBER_API_URL` to match.
