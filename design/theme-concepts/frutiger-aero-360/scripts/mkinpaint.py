import json,sys
O="/home/derrick/aerobeat-pano/out/"
p="equirectangular 360 view, open sunny landscape, lush green grass meadow dotted with many small white daisies and gentle rolling hills with a few round trees, calm turquoise lagoon, clear deep blue sky with big white cumulus clouds, bright midday sun, photograph"
jobs=[{"base":O+f"comp/{c}","out":O+f"pano/{c}_s{s}","seed":s,"prompt":p} for c in sys.argv[1].split(",") for s in [int(x) for x in sys.argv[2].split(",")]]
json.dump({"negative":"birds, leaves, petals, confetti, debris, floating objects, flying objects, insects, trees in the sky, buildings, towers, arches, pillars, poles, structures, objects in the sky, cartoon, illustration, painting, cgi, blurry, lowres, text, watermark, people, dark, night, fog, overcast, buildings in sky, floating island, seam, frame, border",
 "prompt_2":"photorealistic, bright midday sunlight, big white cumulus clouds, vivid clean saturated colors, sharp detail, Frutiger Aero eco-futurism","jobs":jobs},open(sys.argv[3],"w"),indent=1)
