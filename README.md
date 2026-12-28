<h1 align="center">Padippura</h1>

<p align="center">
  <b>Ten sign-in and sign-up screens you can copy.</b><br>
  Each one is a single HTML file. No libraries, no build step, nothing loaded from other sites.
</p>

<p align="center">
  <a href="https://saju-john-sj.github.io/padippura/"><b>Open the gallery</b></a>
  &nbsp;·&nbsp;
  <a href="#use-a-screen">Use a screen</a>
  &nbsp;·&nbsp;
  <a href="LICENSE">MIT licence</a>
</p>

<p align="center">
  <a href="https://saju-john-sj.github.io/padippura/"><img src="docs/gallery.jpg" alt="The Padippura gallery showing the Orbit screen in an arched preview, with the list of screens beside it" width="900"></a>
</p>

Most login pages look the same because they start from the same kit. Padippura gives you ten that don't, and each one still does the boring parts properly: labels, clear error messages, password managers, keyboards and phones.

## The screens

<p align="center"><img src="docs/screens.jpg" alt="Thumbnails of all ten screens" width="900"></p>

| Screen | What it looks like | Good for |
| --- | --- | --- |
| [Orbit](https://saju-john-sj.github.io/padippura/#orbit) | A card floating above a planet, twinkling stars | Space, science, anything that wants a calm night look |
| [Glass](https://saju-john-sj.github.io/padippura/#glass) | Frosted card over slow colour, sign in and sign up as tabs | Consumer apps, creative tools |
| [Ledger](https://saju-john-sj.github.io/padippura/#ledger) | Ink on ruled paper, fields are lines you write on | Writing, notes, journals, schools |
| [Terminal](https://saju-john-sj.github.io/padippura/#terminal) | Amber phosphor screen with a boot message | Developer tools, servers, dashboards |
| [Monsoon](https://saju-john-sj.github.io/padippura/#monsoon) | Rain on a window at dusk, palms behind it | Travel, weather, homestays |
| [Kasavu](https://saju-john-sj.github.io/padippura/#kasavu) | Handloom white with a gold border and a Malayalam greeting | Kerala businesses, weddings, culture |
| [Poster](https://saju-john-sj.github.io/padippura/#poster) | Loud and flat, thick outlines, hard shadows | Playful products, events, side projects |
| [Night ride](https://saju-john-sj.github.io/padippura/#night-ride) | A ghat road at dusk, lane lines rushing toward you | Riding clubs, maps, trip planners |
| [Passcode](https://saju-john-sj.github.io/padippura/#passcode) | Six code boxes, paste works, resend timer | The screen after "we emailed you a code" |
| [Steps](https://saju-john-sj.github.io/padippura/#steps) | Sign-up in three steps with a password strength meter | Longer sign-ups that shouldn't feel long |

<p align="center">
  <img src="docs/phone-monsoon.jpg" alt="Monsoon on a phone" width="240">
  <img src="docs/phone-passcode.jpg" alt="Passcode on a phone" width="240">
  <img src="docs/phone-steps.jpg" alt="Steps on a phone" width="240">
</p>

## Use a screen

1. **Copy it.** Open the [gallery](https://saju-john-sj.github.io/padippura/), pick a screen and press **Copy HTML**, or take the file straight from [`screens/`](screens).
2. **Make it yours.** The colours are CSS variables at the top of each file. Change the app name, the headings and the button words.
3. **Connect your server.** Search the file for `Connect your server here`. That's where the form is ready to send its details to your own sign-in. Until you change it, the screen shows a success message so you can try it.

Because each screen is plain HTML, it drops into anything: a static site, a Flask or Django template, a PHP page, or a React or Vue component (move the markup into your component and the script into an effect).

### Sending the form to your server

The form already has `name` attributes, so the simplest change is to replace the demo timeout with a `fetch`:

```js
fetch('/api/sign-in', { method: 'POST', body: new FormData(form) })
  .then((res) => res.ok ? location.assign('/home') : Promise.reject(res))
  .catch(() => { /* show a message in the form */ });
```

In sign-up mode the same form also sends `name`. The screen tells you which mode it's in with `form.dataset.mode` (`signin` or `signup`).

## What every screen gets right

- Every field has a real label, and errors say how to fix the problem ("Enter an email address like name@example.com").
- The first field with a problem gets focus, and screen readers hear the error with it.
- Show and hide for passwords, plus a Caps Lock warning.
- `autocomplete` hints (`email`, `current-password`, `new-password`, `one-time-code`) so password managers and phones fill things in.
- Works with only a keyboard, with a visible focus ring.
- Backgrounds hold still for people who turn off motion in their system settings.
- Fits a 360 pixel wide phone without sideways scrolling.
- Uses fonts already on the device, so nothing is downloaded.

## Run it yourself

```sh
git clone https://github.com/saju-john-sj/padippura.git
cd padippura
npm start
```

Then open http://localhost:4173. Any static file server works, since there's nothing to build.

### Tests

The tests open every screen in a real browser and check sign in, sign up, errors, show password, phone width, reduced motion and accessibility.

```sh
npm install
npx playwright install chromium
npm test
```

## Contributing

New screens are welcome. A screen should be one file in `screens/`, load nothing from other sites, and pass the tests. Add it to the list in `assets/site.js` and the table above.

## Why the name

A padippura is the gatehouse at the front of a traditional Kerala home. It's the place you pass through before you come inside, which is what a sign-in screen is.

## Licence

MIT, by Saju John. Use the screens in personal and commercial projects, no credit needed.
