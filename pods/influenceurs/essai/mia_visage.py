import sys; sys.path.insert(0, "."); import falkit as f
P=("Natural smartphone portrait photo of a 21-year-old American woman, invented person, not a celebrity: long dark brown hair with soft waves, warm brown eyes, light olive skin with a few faint freckles, "
   "natural thick brows, soft natural makeup, slim and toned, beautiful but realistic, girl-next-door. Head and shoulders, facing the camera, neutral relaxed expression, plain light background, soft window daylight. "
   "Unedited iPhone photo, real skin texture with fine pores, no beauty filter, no text.")
a=f.solde()
res=f.run_many({f"mia_{k}":("fal-ai/nano-banana",{"prompt":P,"num_images":1,"aspect_ratio":"3:4","output_format":"jpeg"}) for k in range(4)})
for n,r in res.items():
    if "images" in r: f.telecharger(r["images"][0]["url"],f"../personas/mia/{n}.jpg"); print(n,"ok")
    else: print(n,r)
f.noter("mia_visages",a,f.solde(),4,"nano-banana texte")
