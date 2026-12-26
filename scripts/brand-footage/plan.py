# id: first frame second, last second, reference second, surfaces (quads at the reference)
box=lambda a,b,c,d:[(a,b),(c,b),(c,d),(a,d)]
CLIPS={
"14603999":dict(t=(0,3.3),ref=1.5,s=dict(
  pillar=dict(q=[(813,16),(875.5,49),(860.5,866.5),(789,882)],affine=False),
  ad=dict(q=[(993.5,678.5),(1099,672.5),(1100.5,791),(992.5,815)]),
  pump=dict(q=[(909,421),(988,438.5),(988,640),(905,640)]))),
"6079419":dict(t=(9.9,18.6),ref=13,s=dict(
  lift=dict(q=box(880,602,1053,790)),
  boxes=dict(q=[(185,521.7),(506.7,521.7),(508.3,672.7),(191.7,672.7)]),
  jack=dict(q=box(1290,815,1440,935)),
  canada=dict(q=[(1700,75),(1912,48),(1912,165),(1702,238)],ref=18.3,affine=True))),
"10817415":dict(t=(2.9,12.1),ref=8,s=dict(
  right=dict(q=[(1539.3,540.7),(1825,540),(1825,740.7),(1543.3,745)]),
  left=dict(q=[(338,502),(550,502),(550,680),(338,680)]))),
"6474637":dict(t=(1.5,13.1),ref=11,s=dict(
  case=dict(q=[(714,560),(806,560),(810,764),(716,778)]),
  bg=dict(q=box(300,230,712,700),affine=True))),
}
