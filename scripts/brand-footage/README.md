# Alder branding on the filmed clips

Puts the Alder colours and logo on objects in the stock clips, and removes other
companies' names. Nothing on a person is changed. Needs ffmpeg, Node, and Python
with numpy and Pillow.

Work in a folder outside the repository with the originals in `raw/<Pexels id>.mp4`
(sources in [ASSET-LICENSES.md](../../public/media/ASSET-LICENSES.md)). `$R` is the
repository.

```bash
node $R/scripts/brand-footage/artwork.mjs            # logo artwork
python $R/scripts/brand-footage/truck_track.py       # truck, 14554258
python $R/scripts/brand-footage/truck_paint.py
# 14603999 station, 6079419 dock, 10817415 warehouse, 6474637 hotel
python $R/scripts/brand-footage/track.py 14603999    # also draws tr-<id>.png to check
python $R/scripts/brand-footage/paint.py 14603999    # add seconds to save test frames instead
cd $R && node scripts/build-footage.mjs <folder>/raw
```

The painters write `raw/<id>-alder.mp4`, which `build-footage.mjs` prefers over the
original. `plan.py` holds the surfaces. All positions are pixels measured on these
clips, so another clip needs its own.
