import sys, json; sys.path.insert(0, "."); import falkit as f
PROMPT = """Describe this photo so that it can be re-shot with a different woman in a different home. Return JSON with keys:
"type": "persona" if a young woman is the main subject, else "objet";
"decor": one of "chambre","salle_de_bain","cuisine","sport","rue","cafe","autre" (the kind of place);
"pose": precise body pose, arms, hands, head, gaze, expression and what she holds (empty if objet);
"cadrage": camera angle and framing (mirror selfie, full body, close-up, top-down, etc.);
"tenue": her clothes by garment, without colours or brands (empty if objet);
"objets": the main objects or food in the frame, without brands;
"lumiere": the light (morning sun, golden hour, soft daylight...);
"autres_personnes": number of other people visible (0 if none)."""
def decrire(path):
    return f.vision([f.uri(path, max_side=1024, quality=85)], PROMPT)
if __name__ == "__main__":
    for p in sys.argv[1:]:
        print(p.split("/")[-1], json.dumps(decrire(p), ensure_ascii=False, indent=1))
