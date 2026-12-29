<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-m3diaworkshop.webp"><img src="../assets/banner-m3diaworkshop.svg" alt="MTbots — M3diaWorkshop" width="86%"></picture> <a href="README.fr.md"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/switch-en.svg"><img src="../assets/switch-en.svg" alt="Lire en français" width="10.7%"></picture></a></p>

# MTbot#5 · M3diaWorkshop — Media Work3r

A clip, a sound or a picture in, ready media packs out, plus 84 ffmpeg runners on a film-set bench. **Code only**: no AI, no API key, no tokens, no fee.

<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/flow-m3diaworkshop-en.svg"><img src="../assets/flow-m3diaworkshop-en.svg" alt="Drop a file, pick a pack, action, download" width="100%"></picture></p>

<p align="center"><img src="../assets/m3diaworkshop.jpg" alt="M3diaWorkshop" width="70%"></p>

## Get started

1. Download [**M3diaWorkshop.zip**](https://github.com/VTLO/MTbots/raw/main/m3diaworkshop/dist/M3diaWorkshop.zip), extract it, double-click `M3diaWorkshop.html`. It works offline and your files stay on your computer.
2. Drop a video, a sound or a picture on the set.
3. Press **ACTION** on a pack, or **Shoot every pack**, then download the zip.
4. For one precise job, open **The rack**: pick a runner, turn the knobs, edit the command if you wish.

## Packs

| Media | Packs |
|---|---|
| Video | social, YouTube, rushes (long takes), master (final cut), delivery, inspection |
| Sound | podcast, audio check |
| Picture | photo (clip, thumbnail, vertical, GIF) |

## Command line: the autonomous worker

```sh
cd m3diaworkshop
node m3diaworkshop.mjs auto clip.mp4 --out out                     # every pack that fits
node m3diaworkshop.mjs run crf --in input=clip.mp4 --set crf=28    # one runner
node m3diaworkshop.mjs watch rushes --pack rushes                  # treat each new file
npm install && node tools/build.mjs                                # rebuild dist/
node --test tests/test.mjs
```

It needs Node.js 18+ and ffmpeg installed.

## Limits

- The browser engine is much slower than installed ffmpeg and limited by memory: use the command line for long or large files.
- In the browser, VP9 WebM and live RTMP streaming are command line only, and frame sequences are saved as PNG.
- It applies fixed recipes. It does not choose shots or write an edit for you.

## Credits

Recipes come from [VTLOffmp3g](https://github.com/VTLO/VTLOffmp3g). [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm) core inside (**GPL**); [DejaVu font](src/LICENSE-DejaVu.txt). This folder is under [GPL-3.0](LICENSE).
