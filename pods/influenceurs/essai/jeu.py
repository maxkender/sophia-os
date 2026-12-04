import sys, os; sys.path.insert(0, "."); import falkit as f
P = {
 "lily": "a slim, lightly toned 20-year-old American woman with honey blonde hair and blue eyes, fair skin",
 "mia": "a slim, toned 21-year-old American woman with long dark brown wavy hair, brown eyes and light olive skin",
}
SHOTS = [
 "close-up portrait facing the camera, soft window light, natural smile",
 "close-up portrait in three-quarter view turned to her left, neutral expression, daylight",
 "side profile portrait facing right, golden hour light outdoors",
 "laughing candidly, head slightly tilted, outdoors in the shade",
 "mirror selfie in a bright bedroom, white baby tee and denim shorts, full body",
 "full body standing on a sunny sidewalk with palm trees, white tank top and light jeans",
 "sitting at a cafe table holding an iced coffee, upper body, cream knit cardigan",
 "in a modern kitchen cutting fruit, upper body, grey t-shirt, hair in a messy bun",
 "sitting in bed in the morning with white sheets, oversized pale pink sweatshirt, sleepy smile",
 "gym mirror selfie in a matching sage green sports bra and leggings, full body",
 "walking on the beach at sunset in a light linen shirt, full body, hair blowing",
 "close-up with her hair in a high sleek ponytail, small gold hoops, looking slightly up",
 "upper body, black fitted long-sleeve top, evening city lights behind her, flash photo",
 "seated on a yoga mat stretching, lilac workout set, three-quarter view",
 "close-up selfie at arm's length, no makeup, natural skin, morning light",
 "full body walking across a crosswalk, beige trench coat, looking at the camera",
]
def main(nom):
    out = f"../personas/{nom}/jeu"; os.makedirs(out, exist_ok=True)
    face = f.uri(f"../personas/{nom}/visage.jpg")
    jobs = {}
    for k, s in enumerate(SHOTS):
        p = (f"The attached image is the single source of truth for her face: same facial structure, eyes, nose, lips and skin, a full likeness. "
             f"New photo of this same woman, {P[nom]}: {s}. Only her in the image. Realistic unedited iPhone photo, real skin texture with fine pores, natural light, no beauty filter, no text, no logos.")
        jobs[f"{k:02d}"] = ("fal-ai/nano-banana/edit", {"prompt": p, "image_urls": [face], "num_images": 1, "aspect_ratio": "3:4", "output_format": "jpeg"})
    res = f.run_many(jobs)
    ok = 0
    for n, r in res.items():
        if "images" in r: f.telecharger(r["images"][0]["url"], f"{out}/{n}.jpg"); ok += 1
        else: print(nom, n, r)
    print(nom, ok, "images")
if __name__ == "__main__":
    main(sys.argv[1])
