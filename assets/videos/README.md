# Palladium videos

The 24-second Instagram Reel, `palladium-flagship-reel.mp4`, opens with two slit experiments. Bohr’s Model follows, then blackbody energy balance and the shift of the wavelength peak. The 32-second `palladium-tour.mp4` opens with hydrogen, includes the same three flagship lessons, then shows three cuts of the hydrogen 3d orbital. Its website and file addresses are stable for existing shares.

Both files are 1080 × 1920 portrait, 30 fps, H.264 with stereo AAC and fast-start MP4 layout. They have original instrumental music, burned-in explanations, English WebVTT tracks, and separate covers.

## Rebuild the videos

With Python, Pillow, NumPy and FFmpeg on the path, run

```sh
python scripts/create-palladium-tour.py
```

The renderer uses the lesson frames and readouts saved in `palladium-tour-source/flagships/`. Its short source clips are sampled states of the interactives. The videos use editorial timing. Run with `--preview-only` to regenerate covers, the social preview, storyboard and captions.

To refresh footage, pass `--captures DIR`. Supply numbered `000.jpg` sequences in the seven clip directories listed in the renderer, the listed detector and orbital stills, and `peaks.json` with the temperature and wavelength readouts corresponding to the spectrum frames.

## What the footage shows

- **Particles vs Waves.** Both slits are open. The first scene compares the independent-particle and coherent-wave predictions. The second uses the electron simulation with path detection off. The count advances through an actual run from one hit to 1,000.
- **Bohr’s Model.** The lesson torch excites hydrogen from n = 1 to n = 3. The next scene follows emission from n = 3 to n = 2, with an enlarged view of the emission screen. The model’s orbit spacing and timing are schematic.
- **Blackbody Radiation.** The balance experiment starts the sphere at 230 K with sunlight switched to 85%. The spectrum experiment uses a separate temperature control. Each wavelength curve is normalized to its own peak. The colour sample combines visible wavelengths and uses display-scaled brightness.
- **Hydrogen orbital.** The tour shows the XY, YZ and ZX cuts of the same 3d orbital aligned with the z axis, paired with density maps.

The homepage links to `tour.html` for the tour and `tour.html#instagram` for the Reel. LinkedIn, Facebook and X share the watch page. The Instagram section offers the Reel MP4 for download or native file sharing. On supported devices the first tap prepares the file and the second opens the device’s sharing menu.
