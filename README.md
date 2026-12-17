# Ali Code: Personal Portfolio

My personal portfolio website, with a working contact form that saves messages to a Google Sheet and emails them to me.

**Live site:** https://agningue-cloud.github.io/portfolio/

![Portfolio homepage](docs/screenshot.png)

## Tech stack

- **Front end:** HTML, CSS, JavaScript (no frameworks)
- **Back end:** Google Apps Script (contact form → Google Sheet + email)
- **Hosting:** GitHub Pages

## Features

- Sections: Home, About, Skills, Projects, Contact
- Light / dark theme toggle
- Respects the "reduce motion" accessibility setting
- Contact form with input validation; if the form backend is not set up, it opens the visitor's email app instead

## How to run

**Website:** no build step needed.

```bash
git clone https://github.com/agningue-cloud/portfolio.git
cd portfolio
# open index.html in your browser, or serve it locally:
python3 -m http.server 8000   # then visit http://localhost:8000
```

**Contact form back end (optional):**

1. Create a Google Sheet, then open **Extensions → Apps Script**.
2. Paste in `google-apps-script/Code.gs` and set `MY_EMAIL` to your address.
3. Run `setup` once and allow the permissions.
4. **Deploy → New deployment → Web app** (Execute as: Me, Who has access: Anyone).
5. Put the Web app URL (ends with `/exec`) in `data-endpoint` on the `<form>` in `index.html`.

## Author

Alioune (Ali) Gningue, Computer Science student at Goshen College
[LinkedIn](https://www.linkedin.com/in/ali-gningue-a46015438/) · [GitHub](https://github.com/agningue-cloud)
