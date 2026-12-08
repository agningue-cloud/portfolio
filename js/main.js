/* =========================================================
   HEADER BEHAVIOR
   1. Light / Dark switch (flips the knob and remembers the choice)
   2. Hamburger menu on phones and tablets
   ========================================================= */

/* ---------- 1. Light / Dark switch ----------
   The theme is stored on <html data-theme="dark|light">. The colors for
   each theme are CSS variables in styles.css. The small script in the
   <head> of index.html applies the saved theme before the page appears,
   so it never flashes the wrong colors. */
   const themeToggle = document.getElementById("theme-toggle");
   const root = document.documentElement;
   
   const showTheme = (theme) => {
     root.dataset.theme = theme;
     if (themeToggle) {
       const dark = theme === "dark";
       themeToggle.setAttribute("aria-checked", dark);   // checked = knob on the DARK side
     }
   };
   
   showTheme(root.dataset.theme === "light" ? "light" : "dark");
   
   if (themeToggle) {
     let fadeTimer;
     themeToggle.addEventListener("click", () => {
       const next = root.dataset.theme === "dark" ? "light" : "dark";
       try { localStorage.setItem("theme", next); } catch (e) {}
   
       // reduced motion: switch instantly
       if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
         showTheme(next);
         return;
       }
   
       // fade the colors (see "THEME SWITCH ANIMATION" in styles.css)
       root.classList.add("theme-switching");
       clearTimeout(fadeTimer);
       fadeTimer = setTimeout(() => root.classList.remove("theme-switching"), 600);
   
       // browsers with View Transitions also cross-fade the background gradients
       if (document.startViewTransition) {
         document.startViewTransition(() => showTheme(next));
       } else {
         showTheme(next);
       }
     });
   }
   
   /* ---------- 2. Hamburger menu ---------- */
   const burger = document.getElementById("nav-burger");
   const menu = document.getElementById("nav-menu");
   
   if (burger && menu) {
     const setMenu = (open) => {
       menu.classList.toggle("open", open);
       burger.setAttribute("aria-expanded", open);
       burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
     };
   
     // open / close with the button
     burger.addEventListener("click", () => {
       setMenu(burger.getAttribute("aria-expanded") !== "true");
     });
   
     // close after tapping a link inside the menu
     menu.addEventListener("click", (e) => {
       if (e.target.closest("a")) setMenu(false);
     });
   
     // close when tapping anywhere outside the header
     document.addEventListener("click", (e) => {
       if (!e.target.closest(".nav")) setMenu(false);
     });
   
     // close with the Escape key (and put focus back on the button)
     document.addEventListener("keydown", (e) => {
       if (e.key === "Escape" && menu.classList.contains("open")) {
         setMenu(false);
         burger.focus();
       }
     });
   
     // close if the window grows to laptop size (e.g. rotating an iPad)
     window.matchMedia("(min-width: 901px)").addEventListener("change", (e) => {
       if (e.matches) setMenu(false);
     });
   }
   
   /* ---------- 3. Highlight the nav link of the section you are viewing ---------- */
   const navLinks = document.querySelectorAll(".nav__link");
   // every section on the page; a section can say which nav link it belongs to
   // with data-nav (for example the Skills section belongs to ABOUT)
   const watched = [...document.querySelectorAll("main section[id]")];
   
   if ("IntersectionObserver" in window && watched.length) {
     const spy = new IntersectionObserver(
       (entries) => {
         entries.forEach((entry) => {
           if (!entry.isIntersecting) return;
           navLinks.forEach((link) => {
             const name = entry.target.dataset.nav || entry.target.id;
             link.classList.toggle("active", link.getAttribute("href") === "#" + name);
           });
         });
       },
       // a thin band across the middle of the screen decides which section is "current"
       { rootMargin: "-45% 0px -50% 0px" }
     );
     watched.forEach((section) => spy.observe(section));
   }
   
   /* ---------- 4. Contact form ----------
      "Send" posts the form to your Google Apps Script web app
      (google-apps-script/Code.gs). The script:
        1. adds a row (date, name, email, message) to your Google Sheet,
        2. emails you the message.
      Put the web app URL in data-endpoint on the <form> in index.html.
      Until that URL is set, Send opens the visitor's email app instead. */
   const contactForm = document.getElementById("contact-form");
   const contactStatus = document.getElementById("contact-status");
   
   if (contactForm && contactStatus) {
     const sendButton = contactForm.querySelector(".contact__send");
     const sendLabel = sendButton.querySelector("span");
     const field = (name) => contactForm.elements[name];
   
     const say = (text, kind) => {
       contactStatus.textContent = text;
       contactStatus.classList.toggle("is-error", kind === "error");
       contactStatus.classList.toggle("is-success", kind === "success");
     };
   
     const setSending = (sending) => {
       sendButton.disabled = sending;
       sendLabel.textContent = sending ? "Sending..." : "Send";
     };
   
     // fallback while no web app URL is set: open the visitor's email app
     const openEmailApp = (name, email, message) => {
       window.location.href =
         "mailto:" + contactForm.dataset.email +
         "?subject=" + encodeURIComponent("Portfolio message from " + name) +
         "&body=" + encodeURIComponent(message + "\n\n" + name + " (" + email + ")");
     };
   
     contactForm.addEventListener("submit", async (e) => {
       e.preventDefault();
       const name = field("name").value.trim();
       const email = field("email").value.trim();
       const message = field("message").value.trim();
   
       // simple checks, one message at a time, and focus the field to fix
       if (!name) { say("Please enter your name.", "error"); field("name").focus(); return; }
       if (!email || !field("email").checkValidity()) {
         say("Please enter a valid email address.", "error");
         field("email").focus();
         return;
       }
       if (!message) { say("Please write a message.", "error"); field("message").focus(); return; }
   
       const endpoint = contactForm.dataset.endpoint || "";
       if (!endpoint.startsWith("https://script.google.com/")) {
         openEmailApp(name, email, message);
         say("Your email app should open with the message ready to send.");
         return;
       }
   
       setSending(true);
       say("Sending your message...");
       try {
         // send only these three fields (browser autofill can't add anything else)
         const data = new FormData();
         data.append("name", name);
         data.append("email", email);
         data.append("message", message);
         const response = await fetch(endpoint, { method: "POST", body: data });
         const result = await response.json();
         if (!result.ok) throw new Error(result.error || "not sent");
   
         contactForm.reset();
         say("Thank you, " + name + "! Your message was sent. I’ll get back to you soon.", "success");
       } catch (err) {
         say("Sorry, your message could not be sent. Please email me at " + contactForm.dataset.email + ".", "error");
       } finally {
         setSending(false);
       }
     });
   }
   
   /* ---------- 5. Images ----------
      Each <img> points to a .jpg. If that file is not there (for example the
      picture is a .png), try the other common endings. If none works, hide
      the <img> so the colored gradient shows instead of a broken image. */
   const imageEndings = ["jpg", "jpeg", "png", "webp", "JPG", "JPEG", "PNG"];
   
   document.querySelectorAll(".project__img, .about__img").forEach((img) => {
     const tryNext = () => {
       const next = Number(img.dataset.try || 0) + 1;
       if (next < imageEndings.length) {
         img.dataset.try = next;
         img.src = img.getAttribute("src").replace(/\.[^./]+$/, "." + imageEndings[next]);
       } else {
         img.hidden = true;
       }
     };
     img.addEventListener("error", tryNext);
     // the image may have failed before this script ran
     if (img.complete && img.naturalWidth === 0) tryNext();
   });
   
   /* =========================================================
      SCROLL TRANSITIONS
      - splits the big titles into words so they can rise one by one
      - reveals elements (data-reveal) when they enter the screen
      - moves orbs and glows at different speeds (depth) and softly dims
        a section as it leaves
      ========================================================= */
   const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
   
   /* ---------- A. split titles into words ---------- */
   document.querySelectorAll("[data-split]").forEach((title) => {
     const text = title.textContent.trim();
     title.setAttribute("aria-label", text);   // screen readers read the whole title
     title.textContent = "";
     text.split(/\s+/).forEach((word, i) => {
       const span = document.createElement("span");
       span.className = "word";
       span.textContent = word;
       span.setAttribute("aria-hidden", "true");
       span.setAttribute("data-reveal", "up");
       span.style.setProperty("--i", i + 1);
       title.appendChild(span);
     });
   });
   
   /* ---------- B. reveal on scroll ---------- */
   const revealItems = document.querySelectorAll("[data-reveal]");
   
   // after the animation is over, remove the attribute so hover effects and the
   // floating orbs work normally again
   const finishReveal = (el) => {
     el.classList.add("is-done");
     el.removeAttribute("data-reveal");
   };
   
   if (reduceMotion || !("IntersectionObserver" in window)) {
     revealItems.forEach((el) => {
       el.classList.add("is-visible");
       finishReveal(el);
     });
   } else {
     const revealer = new IntersectionObserver(
       (entries) => {
         entries.forEach((entry) => {
           if (!entry.isIntersecting) return;
           const el = entry.target;
           el.classList.add("is-visible");
           revealer.unobserve(el);
           setTimeout(() => finishReveal(el), 3500);
         });
       },
       { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
     );
     revealItems.forEach((el) => revealer.observe(el));
   }
   
   /* ---------- C. depth + hand-off while scrolling ---------- */
   if (!reduceMotion) {
     const sections = [...document.querySelectorAll("main > section")];
     let waiting = false;
   
     const update = () => {
       const vh = window.innerHeight;
       sections.forEach((section) => {
         const r = section.getBoundingClientRect();
         if (r.bottom < -vh || r.top > vh * 2) return;           // far away, skip
         // --sp: 0 when the section is centered on screen, about -1 above it, +1 below it
         const sp = (r.top + r.height / 2 - vh / 2) / vh;
         // --leave: 0 until a third of the section has scrolled past the top, then 0 to 1
         const leave = Math.min(Math.max((-r.top - r.height * 0.3) / (r.height * 0.7), 0), 1);
         section.style.setProperty("--sp", sp.toFixed(3));
         section.style.setProperty("--leave", leave.toFixed(3));
       });
       waiting = false;
     };
   
     const onScroll = () => {
       if (!waiting) {
         waiting = true;
         requestAnimationFrame(update);
       }
     };
     window.addEventListener("scroll", onScroll, { passive: true });
     window.addEventListener("resize", onScroll);
     update();
   }