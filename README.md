# Jesse Mäkelä - CV Website

## 🔗 Link to the website

[Click here](https://jessejmakela.github.io/CV/)

## ✏️ Sivun päivittäminen

1. Muokkaa sisältöä tiedostossa `content/cv.json` (otsikot ja napit: `content/ui.json`). Jokainen teksti kirjoitetaan muodossa `{ "fi": "...", "en": "..." }`.
2. Aja `node build.mjs`. Skripti generoi `index.html`- ja `english/index.html`-tiedostot ja päivittää "Päivitetty"-päiväyksen. Jos jostain kentästä puuttuu toinen kieli, build epäonnistuu ja kertoo, mistä kentästä on kyse.
   Samalla syntyvät valmiit PDF:t `Jesse-Makela-CV.pdf` ja `Jesse-Makela-CV-EN.pdf` (tarvitsee Chromen tai Edgen koneelta; polun voi antaa `CHROME_PATH`-muuttujalla). Skripti varoittaa, jos PDF on yli 2 sivua. `node build.mjs --no-pdf` ohittaa PDF:t.
3. Commitoi muutokset, myös generoidut HTML- ja PDF-tiedostot. GitHub Pages julkaisee sivun automaattisesti.

Älä muokkaa `index.html`- tai `english/index.html`-tiedostoja käsin, koska seuraava build ylikirjoittaa ne. Rakennetta muutetaan tiedostossa `templates/page.html` ja `build.mjs`:ssä, ulkoasua tiedostossa `css/styles.css`.

Tarvitset vain Noden (ei npm-paketteja). `TODO:`-alkuiset tekstit näkyvät sivulla korostettuina, kunnes ne korvataan.

## 📝 About (English)

My personal CV website in Finnish and English. Content lives in `content/cv.json`; a dependency-free Node script (`build.mjs`) generates static HTML for both languages. Plain HTML and CSS, works on any device and prints as a clean one-column PDF.

## 📝 Tietoa (Suomi)

Tämä projekti on CV:ni nettisivun muodossa, suomeksi ja englanniksi. Sisältö on tiedostossa `content/cv.json`, ja riippuvuukseton Node-skripti (`build.mjs`) generoi siitä staattisen HTML:n molemmille kielille. Sivu toimii kaikilla laitteilla ja tulostuu siistiksi yksipalstaiseksi PDF:ksi.
