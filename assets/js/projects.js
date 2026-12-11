/* ===========================================================================
   projects.js — THE ONLY FILE YOU EDIT TO ADD OR CHANGE A PROJECT
   ---------------------------------------------------------------------------
   Everything on the site is generated from this array: the sidebar navigation,
   the project list on the home page, and the whole of each project page.

   TO ADD A PROJECT
   1. Copy any object below and change the fields.
   2. Give it a unique `slug` (lowercase, hyphens — it becomes the filename).
   3. Copy projects/_template.html to projects/<slug>.html and change the two
      marked lines inside it (data-slug and <title>).
   4. Drop images into assets/img/projects/<slug>/.
   No other file needs touching.

   FIELD REFERENCE
     slug          string   unique id + filename, e.g. "f16-flight-simulator"
     title         string   shown everywhere
     short         string   optional. A shorter name for the header menu.
     hidden        bool     optional. true hides the project from visitors
                            (draft mode still shows it).
     category      string   one of window.CATEGORIES below — groups the sidebar and home list
     year          string   "2023" — use "TODO" if unconfirmed
     tagline       string   one line, sits under the title
     summary       string   2-3 sentences, shown in the home page list
     role          string   e.g. "Solo developer", "Technical Artist"
     contributions array    bullet list of what you personally built
     platform      string   e.g. "Windows (PC)", "Web (desktop + mobile)"
     teamSize      string   e.g. "1 (solo)", "4"
     length        string   e.g. "8 months"
     engine        string   e.g. "Unreal Engine 5"
     tools         array    everything else: DCC apps, libraries, languages
     hero          object   { type: "image" | "video", src, poster, alt }
                            type "video" expects a self-hosted .mp4 in src and
                            a poster image; it autoplays muted and loops.
     thumb         string   small image used in the home page list
     breakdown     array    [{ heading, body: [ "paragraph", "paragraph" ] }]
     gallery       array    [{ src, alt, caption }]
     demo          object   { url, poster, note } or null
                            url = a page inside demos/ or any external URL.
                            Loads in an iframe ONLY after the visitor clicks.
     video         object   { youtubeId, poster, title } or null
                            Also click-to-load; nothing is requested from
                            YouTube until the visitor asks for it.
     game          string   optional. Name of a script in assets/js/ that runs
                            a playable game in place of the hero image; the
                            script is loaded only on that project's page.
                            "cubois-escape" is the one that exists.

   OPTIONAL EXTRAS (leave out any you do not need)
     metrics       array    [{ label, value }] — frame times, tri counts,
                            draw calls, resolution. Shown in the datasheet.
     compare       array    [{ before, after, beforeLabel, afterLabel, caption }]
                            Before/after image sliders. Ideal for shaders,
                            materials, post-processing, wireframe vs shaded.
     model         object   { src, poster, environment, note } — a .glb/.gltf
                            shown in an interactive 3D viewer, loaded on click.
     spin          object   A turntable: photographs of the object shot one
                            step at a time, played back by dragging.
                              { dir: "assets/img/projects/<slug>/spin",
                                count: 24, ext: "webp", pad: 2,
                                alt, note, heading }
                            Files are <dir>/01.<ext> … Use `frames: [ ... ]`
                            instead of dir/count to name them yourself. 24-36
                            frames is a full turn; only the first is loaded
                            until a visitor starts turning it.
     configurator  object   A real-time 3D configurator, car-configurator
                            style: live material/colour/geometry swaps, time
                            of day, camera positions, snapshot, share link.
                              { ready, heading, note, poster,
                                model: { src: "assets/models/x.glb",
                                         parts: { shade: ["Shade*"] } },
                                options: [ { id, label, kind, target,
                                             choices: [ ... ] } ] }
                            kind is "colour" ({ color }), "material"
                            ({ material: { roughness, metalness,
                            transmission, thickness, sheen, glow } }),
                            "light" ({ kelvin }), or omitted for geometry
                            (options with id "size" take { scale }, id
                            "mount" takes "pendant" / "table"). target is the
                            slot it acts on; `default` names the choice
                            selected first. With no model.src a procedural
                            star lamp stands in. ready: false keeps the whole
                            section in draft mode only.
     links         array    [{ label, url }] — a shop, a team site, a store
                            page. Shown as a "Links" row in the datasheet.
     code blocks   a breakdown body entry may be an object instead of a string:
                            { code: "...", lang: "hlsl", file: "Wave.usf", caption }

   ANY VALUE MAY BE THE STRING "TODO" — it renders as a visible blue TODO chip
   on the page so you can spot what still needs filling in. Set `demo` or
   `video` to null to hide that whole section.
   =========================================================================== */

/* ---------------------------------------------------------------------------
   CATEGORIES — the groups the sidebar and the home page are organised into,
   in this order. Rename or reorder freely. A category with no projects still
   shows in the sidebar with a TODO marker so the structure is visible while
   you fill it in; delete it from this list to hide it. A project whose
   category is not listed here is appended at the end under "Other".
   --------------------------------------------------------------------------- */
window.CATEGORIES = [
  "Game dev",
  "Technical art",      /* shaders, Unreal materials, splines, tooling */
  "Dev projects",
  "Physical products",
  "Simulation",         /* engineering side only: its own projects, and others filed here with alsoAs */
  "Browser games",      /* small playable things, built for the browser */
  "Comedy",
  "Music"
];

/* ---------------------------------------------------------------------------
   SIDES — the two sides of the portfolio. The switch at the top of every
   page shows one side at a time. A project shows in the track that lists its
   category; `alsoIn: "engineering"` (or "creative") adds it to the other too,
   and `alsoAs: "Simulation"` files it under that heading on the other side.
   A link like swlportfolio.com/?track=engineering opens straight on a side.
   Buttons show in this order; `default: true` is the side a new visitor sees.
   --------------------------------------------------------------------------- */
window.SIDES = [
  { id: "engineering", label: "Engineering, CAD & simulation",
    categories: ["Physical products", "Simulation"] },
  { id: "creative",    label: "Games, tech art & music", default: true,
    categories: ["Game dev", "Technical art", "Dev projects", "Browser games", "Comedy", "Music"] }
];

window.PROJECTS = [

  /* ---------------------------------------------------------------- 00 --- */
  {
    slug: "reachout",
    title: "Reachout",
    category: "Game dev",
    year: "2024–present",
    tagline: "A physics-based parkour adventure game, built solo in Unreal Engine.",
    summary:
      "Reachout is a first-person action-adventure game about precise, physically driven movement: the player jumps, runs, climbs and uses their own hands to make their way up a mountain world. The character is a physics body driven by forces, and a grab system built on physics constraints lets the player swing from holds and pull themselves up.",

    role: "Solo developer",
    contributions: [
      "Physics-based movement system",
      "Grab system",
      "Environment art",
      "Highly flexible shaders",
      "Main menu with settings, key bindings, level selection and audio settings",
      "Clickable items and birds driven by simple AI scripts"
    ],
    platform: "PC (Steam)",
    teamSize: "Solo",
    length: "Ongoing",
    engine: "Unreal Engine",
    tools: ["C++", "Blueprints", "Blender", "Substance", "Houdini"],

    links: [
      { label: "On ArtStation", url: "https://www.artstation.com/artwork/gRYY6L" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/reachout/hero.webp",
      poster: "assets/img/projects/reachout/hero.webp",
      alt: "A sunlit meadow of tall grass and white flowers, a pond and a trail sign behind it, and a tall rock stack topped with pine trees in the distance"
    },
    thumb: "assets/img/projects/reachout/thumb.webp",

    breakdown: [
      {
        heading: "What the player does",
        body: [
          "Reachout is an action-adventure platformer played in first person. The player controls their arms and hands directly to grab, lift and move objects, and climbing is done by hand, with movement and body weight tied together.",

          "A story-driven campaign leads up a series of floating levels with obstacle courses, logic puzzles, story and mysteries. Challenge levels are large obstacle courses against the clock, characters living in the mountains hand out quests and coins, and an in-game level editor lets players build their own levels. Single-player is the focus, with multiplayer as an extra mode.",

          "It is inspired by parkour, Norwegian nature and games like Mirror’s Edge and Portal."
        ]
      },
      {
        heading: "Movement driven by forces",
        body: [
          "The character is not moved by a standard character controller. It is a physics body, " +
          "and the player moves it by applying forces to it. How it moves " +
          "comes out of the simulation instead of being set directly.",

          "The physics character has a C++ core exposed to Blueprints, and the physics itself runs in " +
          "C++ for performance.",

          "TODO — what was hardest to get feeling right, and how you tuned it (damping, air " +
          "control, ground detection, etc.)."
        ]
      },
      {
        heading: "The grab system",
        body: [
          "Grabbing attaches the character to the world with physics constraints. Because the body " +
          "stays simulated while it hangs, the player can swing from a hold or pull themselves up.",

          "TODO — what the player can grab, and how the constraints are set up and released."
        ]
      },
      {
        heading: "One master material",
        body: [
          "The environment shaders are built on a single master material with a large set of " +
          "parameters, so the surfaces across the world come from one shader rather than many " +
          "separate ones.",

          "TODO — which features the parameters cover (moss, wind, colour variation, etc.) and " +
          "how the master material is set up."
        ]
      },
      {
        heading: "Main menu",
        body: [
          "The main menu is built from scratch: settings, key bindings, level selection, audio settings and more, set in a live Unreal scene with clickable items and birds driven by simple AI scripts."
        ]
      }
    ],

    gallery: [
      { group: "Gameplay", video: "assets/video/reachout/gameplay.mp4", caption: "Gameplay: boulder and stream", poster: "assets/video/reachout/gameplay-poster.webp", alt: "Clip: the camera moving over a mossy boulder with bellflowers, past birch trees and a rock stack beside a stream" },
      { group: "Gameplay", src: "assets/img/projects/reachout/gallery-04-climbing-hands.webp", caption: "Climbing with physics hands", alt: "First-person view of the player's hands gripping a rock face while climbing, a floating island and trees below" },
      { group: "Gameplay", src: "assets/img/projects/reachout/gallery-05-hands-on-beam.webp", caption: "Pulling up onto a beam", alt: "First-person view of both hands pulling up onto a wooden beam, with ruins on floating islands ahead" },
      { group: "Environments", video: "assets/video/reachout/forest-path.mp4", caption: "Forest path", poster: "assets/video/reachout/forest-path-poster.webp", alt: "Clip: moving down a forest path between spruces, mossy boulders, grass and wildflowers" },
      { group: "Environments", src: "assets/img/projects/reachout/gallery-01.webp", alt: "Wide view of the meadow: a mossy boulder and white flowers in tall grass, a pond, pine trees and a tall rock stack under a blue sky", caption: "Meadow and boulder" },
      { group: "Environments", src: "assets/img/projects/reachout/gallery-02.webp", alt: "The same meadow framed through the branches of a pine tree in the foreground, the rock stack in the centre", caption: "Meadow through the pines" },
      { group: "Environments", src: "assets/img/projects/reachout/gallery-03.webp", alt: "Close-up of the pond: a sandy bank, lily pads, glowing fireflies over mossy rocks, and a wooden trail sign with a blue band", caption: "Pond bank with fireflies" },
      { group: "Environments", src: "assets/img/projects/reachout/gallery-06-floating-rock-sunset.webp", caption: "Floating island and portal", alt: "A floating rock island at sunset above a sea of clouds, with a glowing blue portal on it" },
      { group: "Environments", src: "assets/img/projects/reachout/gallery-07-island-above-clouds.webp", caption: "Temple island above the clouds", alt: "A floating island with a small temple and stairs above bright clouds, birds flying past" },
      { group: "Environments", src: "assets/img/projects/reachout/gallery-08-lava-cave.webp", caption: "Lava cave", alt: "A cave lit by orange lava falls, with red crystals and a glowing purple light" },
      { group: "Environments", src: "assets/img/projects/reachout/gallery-09-night-pond.webp", caption: "Night pond with fireflies", alt: "A forest pond at night, lit by glowing flowers and fireflies" },
      { group: "Environments", src: "assets/img/projects/reachout/gallery-10-lily-pond.webp", caption: "Lily pond island", alt: "A grassy island with a blue lily pond, pine trees and a statue, sea in the background" },
      { group: "Environments", src: "assets/img/projects/reachout/gallery-14-crystal-cave.webp", caption: "Crystal cave", alt: "A cave at night lit by glowing blue crystals, with a rock creature with glowing eyes among mushrooms in the grass" },
      { group: "Master material: Terrain", src: "assets/img/projects/reachout/gallery-15-master-material.webp", caption: "Material instance: cliff, ground and grass blending", alt: "A material instance in Unreal Engine on a preview sphere showing blended rock and ground with a hint of moss, beside its parameter groups: cliff and grass blend, cliff blend, global scalars, cliff, ground and grass textures, blend colours, ground blend with height, and texture scales", fit: "contain" },
      { group: "Master material: Terrain", src: "assets/img/projects/reachout/gallery-16-shader-complexity.webp", caption: "Shader complexity: in the green, 860 base-pass instructions", alt: "The same material instance in the Shader Complexity view: the viewport is bright green on the good end of the scale, with 860 base-pass shader instructions and 10 of 16 texture samplers listed in the corner", fit: "contain" },
      { group: "Master material: Terrain", src: "assets/img/projects/reachout/gallery-17-material-graph.webp", caption: "Node graph", alt: "The terrain master material open in the Unreal Engine material editor: a preview sphere of brown rock with a touch of green moss, and a large node graph with commented sections named Cliffs, Contrast Blend and Allign, with 9 of 16 texture samplers in the stats panel", fit: "contain" },
      { group: "Master material: Foliage", src: "assets/img/projects/reachout/gallery-18-foliage-instance.webp", caption: "Material instance: hue shift, tint and wind", alt: "A spruce foliage material instance in Unreal Engine: green, jagged spruce cards on a preview sphere, beside its parameters for hue shift, subsurface colour, a painted base colour texture, tint, and wind intensity, speed and weight", fit: "contain" },
      { group: "Master material: Foliage", src: "assets/img/projects/reachout/gallery-20-foliage-complexity.webp", caption: "Shader complexity: in the green, 5 texture samplers", alt: "The spruce foliage material instance in the Shader Complexity view: the foliage cards show dark on a bright green viewport at the good end of the scale, with 5 of 16 texture samplers listed in the corner", fit: "contain" },
      { group: "Master material: Foliage", src: "assets/img/projects/reachout/gallery-19-foliage-graph.webp", caption: "Node graph: two-sided normals and wind", alt: "The spruce foliage master material in the Unreal Engine material editor: a masked, two-sided material with the subsurface shading model, and a node graph with commented sections named Extra Colour, Twosided Normal, WPO and Waves 2", fit: "contain" },
      { group: "Master material: Foliage", src: "assets/img/projects/reachout/gallery-21-trees-hue-shift.webp", caption: "In the game: one tree, many colours", alt: "Stylized spruce trees on a mossy cliff above the sea, all using the same foliage material with different colours: dark green, bright lime, orange and icy turquoise", fit: "contain" },
      { group: "UI", src: "assets/img/projects/reachout/gallery-12-main-menu.webp", caption: "Main menu in the widget editor", alt: "The game's main menu being built in Unreal's widget editor", fit: "contain" },
      { group: "UI", src: "assets/img/projects/reachout/gallery-13-widget-blueprint.webp", caption: "Main menu Blueprint", alt: "The Widget Blueprint graph behind the main menu", fit: "contain" }
    ],

    demo: null,

    video: {
      youtubeId: "TODO",
      poster: "assets/img/projects/reachout/poster-video.svg",
      title: "TODO — Reachout gameplay"
    }
  },

  /* ---------------------------------------------------------------- 01 --- */
  {
    slug: "f16-flight-simulator",
    alsoIn: "engineering",
    alsoAs: "Simulation",
    title: "F-16 Flight Simulator",
    category: "Game dev",
    year: "2024–2025",
    tagline: "A physically-grounded fighter jet simulator built in Unreal Engine.",
    summary:
      "A full flight simulator covering takeoff, manual flight, landing, weapon systems and " +
      "checkpoint-based missions against enemy units. The flight model is derived from mass, " +
      "moment of inertia and conservation of momentum rather than scripted animation, and the " +
      "terrain is generated from GIS data of real locations.",

    role: "Solo developer",
    contributions: [
      "Flight model built on mass, moment of inertia and conservation of momentum",
      "Takeoff, manual flight and landing behaviour, including ground handling",
      "Weapon systems and enemy unit behaviour",
      "Predictive missile tracking, written in C++",
      "Checkpoint-based mission structure and objective flow",
      "Terrain pipeline generating playable landscapes from real-world GIS data",
      "TODO — add anything else you owned on this project"
    ],
    platform: "PC",
    teamSize: "Solo",
    length: "TODO",
    engine: "Unreal Engine",
    tools: ["Blueprints", "C++", "TODO — GIS / terrain tools", "TODO — DCC apps"],

    links: [
      { label: "On ArtStation", url: "https://www.artstation.com/artwork/o0bW9J" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/f16-flight-simulator/hero.webp",
      poster: "assets/img/projects/f16-flight-simulator/hero.webp",
      alt: "An F-16 with a Norwegian flag on its tail on an airbase runway at sunset, hangars and mountains behind it"
    },
    thumb: "assets/img/projects/f16-flight-simulator/thumb.webp",

    breakdown: [
      {
        heading: "The flight model",
        body: [
          "Rather than animating the aircraft along authored paths, the simulator treats the F-16 " +
          "as a rigid body with real mass and a real moment of inertia. Control surfaces apply " +
          "torques, thrust applies force, and the resulting motion falls out of conservation of " +
          "momentum. The aircraft is never told where to go — it is pushed, and it responds.",

          "This matters most at the edges of the envelope. Because angular momentum is carried " +
          "rather than damped away, the jet holds rotation through a manoeuvre the way a real " +
          "airframe does, and energy management becomes something the pilot has to think about " +
          "instead of something the system quietly handles.",

          "The simulator is built in Blueprints and C++. The Blueprint logic is exposed to C++, so the " +
          "tick-heavy maths, such as aerodynamics and targeting, runs in C++ for performance.",

          "TODO — add the specifics here: which aerodynamic coefficients you modelled, how you " +
          "tuned the lift and drag curves, and what you deliberately simplified.",

          /* A code block — replace with a real excerpt. Any breakdown entry can be one. */
          {
            lang: "c++",
            file: "TODO — FlightModel.cpp",
            code:
              "// TODO — replace with a real excerpt from the flight model\n" +
              "FVector Torque = ControlSurfaceTorque(Input, Airspeed);\n" +
              "AngularMomentum += Torque * DeltaTime;          // conserved, never damped\n" +
              "FVector Omega = InverseInertia.TransformVector(AngularMomentum);\n" +
              "Body->SetAngularVelocityInRadians(Omega, false);",
            caption: "TODO — one line on what this excerpt shows."
          }
        ]
      },
      {
        heading: "Terrain from real-world GIS data",
        body: [
          "The playable terrain is not sculpted by hand. Elevation data for real locations is " +
          "processed into heightmaps and brought into Unreal as landscape, so the geography a " +
          "pilot flies over corresponds to somewhere that actually exists — which gives navigation " +
          "and low-level flight a reference frame that invented terrain cannot.",

          "TODO — name the data source (SRTM, Kartverket, etc.), the area you used, and describe " +
          "the processing steps and the resolution you settled on."
        ]
      },
      {
        heading: "Combat and mission systems",
        body: [
          "On top of the flight model sit the systems that make it a game: selectable weapon " +
          "systems with their own targeting behaviour, enemy units that react to the player, and " +
          "a checkpoint-driven mission structure that sequences objectives and tracks progress " +
          "through a sortie.",

          "TODO — describe the weapon types, how targeting and lock-on work, and what the enemy " +
          "units actually do."
        ]
      },
      {
        heading: "Predictive missile tracking",
        body: [
          "Missile tracking is written in C++ and built on a predictive model. Instead of steering " +
          "at where the target is now, a missile works out where the target will be further ahead " +
          "and flies to meet it. In the video at the top of the page, the red lines are those prediction paths, " +
          "reaching out in front of the jet.",

          "TODO — what the prediction is based on (the target's velocity, acceleration?), how far " +
          "ahead it looks, and how often it is recalculated."
        ]
      },
      {
        heading: "What I would do differently",
        body: [
          "TODO — this section is optional, but it is the one hiring managers read closely. A " +
          "short, honest paragraph about a limitation you hit or a decision you would reverse " +
          "says more about your engineering judgement than a feature list does."
        ]
      }
    ],

    gallery: [
      { group: "In game", src: "assets/img/projects/f16-flight-simulator/gallery-01-runway.webp", caption: "Airbase at sunset", alt: "An F-16 with a Norwegian flag on its tail on an airbase runway at sunset, hangars and mountains behind it" },
      { group: "In game", src: "assets/img/projects/f16-flight-simulator/gallery-02-terrain.webp", caption: "Terrain from real-world GIS data", alt: "Aerial view of snow-streaked mountains and islands in a blue sea, with low cloud over the peaks" },
      { group: "In game", src: "assets/img/projects/f16-flight-simulator/gallery-03-carrier.webp", caption: "Carrier and checkpoint rings at night", alt: "An aircraft carrier at sea under a starry night sky, with green and orange checkpoint rings above the deck and on a mountain top" },
      { group: "Modelling", src: "assets/img/projects/f16-flight-simulator/gallery-04-cockpit.webp", caption: "Cockpit model in Blender", alt: "The textured F-16 cockpit model in Blender, with the ejection seat, flight stick and instrument panels" },
      { group: "Blueprints and C++", src: "assets/img/projects/f16-flight-simulator/gallery-05-gun-tower.webp", caption: "Gun tower: model, detection range and logic", alt: "Four panels: the gun tower model in Blender, its yellow detection range in the game world, the tower on a concrete platform by the sea, and its Blueprint graph" },
      { group: "Blueprints and C++", src: "assets/img/projects/f16-flight-simulator/gallery-06-homing-blueprint.webp", caption: "Missile homing Blueprint", alt: "An Unreal Blueprint graph for missile homing, drawing a debug line along the predicted path", fit: "contain" },
      { group: "Blueprints and C++", src: "assets/img/projects/f16-flight-simulator/gallery-07-projectile-settings.webp", caption: "Missile projectile settings", alt: "Unreal's Projectile Movement settings for the missile, with homing enabled", fit: "contain" },
      { group: "Blueprints and C++", src: "assets/img/projects/f16-flight-simulator/gallery-08-blueprint-overview.webp", caption: "Blueprint overview", alt: "Overview of a large Unreal Blueprint graph arranged in commented groups", fit: "contain" },
      { group: "Blueprints and C++", src: "assets/img/projects/f16-flight-simulator/gallery-09-gun-tower-cpp.webp", caption: "Gun tower in C++", alt: "C++ source and header for the gun tower actor in Visual Studio" }
    ],

    metrics: [
      { label: "Frame time",  value: "TODO ms" },
      { label: "Resolution",  value: "TODO" },
      { label: "Terrain",     value: "TODO km²" },
      { label: "Triangles",   value: "TODO" }
    ],

    compare: [
      {
        before: "TODO — assets/img/projects/f16-flight-simulator/compare-before.webp",
        after:  "TODO — assets/img/projects/f16-flight-simulator/compare-after.webp",
        beforeLabel: "Before", afterLabel: "After",
        caption: "TODO — e.g. raw GIS heightmap vs. the finished landscape, or wireframe vs. shaded."
      }
    ],

    model: {
      src: "TODO — assets/models/f16.glb",
      poster: "assets/img/projects/f16-flight-simulator/hero.webp",
      note: "TODO — one line about the asset (tri count, texture budget)."
    },

    demo: null,

    video: {
      youtubeId: "9Tzerd3Anp8",
      top: true,
      poster: "assets/img/projects/f16-flight-simulator/poster-video.webp",
      title: "Flight sim demo with gun towers"
    }
  },

  /* ---------------------------------------------------------------- 02 --- */
  {
    slug: "nexo-vehicle-configurator",
    alsoIn: "engineering",
    alsoAs: "Simulation",
    title: "Nexo Vehicle Configurator",
    category: "Dev projects",
    year: "2023",
    tagline: "A runtime vehicle configurator with live materials, weather and time of day.",
    summary:
      "A real-time configurator built in Unreal where every choice is applied at runtime: " +
      "material and colour swapping, animated landing gear, dynamic weather and cloud systems, " +
      "a full time-of-day cycle, and multiple camera modes for presenting the vehicle. The " +
      "aircraft can also be flown, with a VTOL flight controller built on thrust and gravity physics.",

    role: "Solo developer",
    contributions: [
      "Runtime material and colour swapping across multiple configurable slots",
      "Animated landing gear driven by the configurator state",
      "Dynamic weather and volumetric cloud system",
      "Time-of-day cycle with matching lighting response",
      "Four camera modes: orbit, front, side and interior",
      "The configurator built entirely in Blueprints",
      "Virtual production with an iPhone (ARKit) as the camera",
      "VTOL flight controller built on thrust and gravity physics",
      "TODO — add anything else you owned on this project"
    ],
    platform: "PC",
    teamSize: "Solo",
    length: "TODO",
    engine: "Unreal Engine",
    tools: ["Blueprints", "Blender", "ARKit", "TODO — material authoring tools"],

    links: [
      { label: "On ArtStation", url: "https://www.artstation.com/artwork/GeqZYQ" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/nexo-vehicle-configurator/hero.webp",
      poster: "assets/img/projects/nexo-vehicle-configurator/hero.webp",
      alt: "The red Nexo aircraft flying above a sea of clouds towards a low sun"
    },
    thumb: "assets/img/projects/nexo-vehicle-configurator/thumb.webp",

    breakdown: [
      {
        heading: "Runtime material system",
        body: [
          "Every configurable surface is a material slot driven by parameter collections, so a " +
          "colour or finish change is a parameter write rather than a mesh or material swap. That " +
          "keeps switching instant and avoids the hitching you get when a configurator loads new " +
          "assets mid-session.",
          "TODO — describe the material graph, how many slots there are, and how you handled " +
          "finishes like metallic flake, clearcoat or fabric."
        ]
      },
      {
        heading: "Weather, clouds and time of day",
        body: [
          "The environment is fully dynamic: cloud coverage, weather state and sun position are " +
          "all driveable at runtime, and the vehicle materials respond correctly to each — wet " +
          "surfaces, overcast diffusion and a low golden-hour sun all read differently on the same " +
          "paint.",
          "TODO — note which sky and cloud system you used, and how you kept lighting consistent " +
          "across the full day cycle."
        ]
      },
      {
        heading: "VTOL flight controller",
        body: [
          "The aircraft is not only for looking at: it can be flown. The VTOL flight controller is " +
          "built on thrust and gravity physics, so the aircraft lifts off, hovers and moves because " +
          "its thrust works against gravity, not because it follows a scripted path.",

          "TODO — how the thrust is directed for take-off and forward flight, and how pitch, roll " +
          "and yaw are controlled."
        ]
      },
      {
        heading: "Virtual production",
        body: [
          "Nexo also served as a virtual production project with an experimental input and camera " +
          "setup. An iPhone, using ARKit, works as an external digital camera: its sensor data steers " +
          "the camera direction in real time, much like head tracking. At the same time an Xbox " +
          "controller drives the character and the aircraft, switching control seamlessly depending " +
          "on context.",

          "The aircraft and its moving parts were rigged in Blender for use in Unreal, along with " +
          "rigged and animated characters."
        ]
      },
      {
        heading: "Camera modes",
        body: [
          "Four cameras present the aircraft, switched with the number keys 1 to 4: an orbit " +
          "camera that circles it, fixed front and side views, and an interior camera inside the " +
          "cockpit. A single key resets the camera back to its starting view."
        ]
      }
    ],

    gallery: [
      { group: "Configurator", src: "assets/img/projects/nexo-vehicle-configurator/gallery-01-above-clouds.webp", caption: "Above the clouds", alt: "The red Nexo aircraft flying above a sea of clouds towards a low sun" },
      { group: "Configurator", src: "assets/img/projects/nexo-vehicle-configurator/gallery-02-configurator.webp", caption: "The configurator", alt: "The configurator with the aircraft in red paint on a rooftop pad, snowy mountains and sea behind, paint, light, windshield and add-on options on the left and weather and sun controls on the right" },
      { group: "Configurator", src: "assets/img/projects/nexo-vehicle-configurator/gallery-03-green-paint.webp", caption: "Metallic green paint", alt: "The aircraft in metallic green paint on a concrete pad among rocks, with snow-capped mountains behind" },
      { group: "Configurator", video: "assets/video/nexo-vehicle-configurator/flight.mp4", sound: true, caption: "In flight: from the cockpit, over the mountains and above the clouds", poster: "assets/video/nexo-vehicle-configurator/flight-poster.webp", alt: "Clip: the aircraft on the ground at night, then the view from its cockpit flying past mountains and climbing above the clouds at sunset", fit: "contain" },
      { group: "Modelling", src: "assets/img/projects/nexo-vehicle-configurator/gallery-05-blender-wireframe.webp", caption: "Wireframe in Blender", alt: "Wireframe view of the aircraft model in Blender, on the landing pad" },
      { group: "Modelling", src: "assets/img/projects/nexo-vehicle-configurator/gallery-06-cockpit-wireframe.webp", caption: "Cockpit wireframe", alt: "Wireframe view inside the cockpit in Blender: the steering wheel, dashboard and a pilot in a helmet" },
      { group: "Modelling", src: "assets/img/projects/nexo-vehicle-configurator/gallery-07-blender-scene.webp", caption: "Blender scene", alt: "The aircraft on its landing pad in the Blender scene, with the outliner and properties panels open" },
      { group: "Modelling", src: "assets/img/projects/nexo-vehicle-configurator/gallery-08-pilot-rig.webp", caption: "Pilot and passenger rig", alt: "The open cockpit in Blender with the pilot and passenger figures seated, showing the rig" },
      { group: "Unreal", src: "assets/img/projects/nexo-vehicle-configurator/gallery-04-pawn-blueprint.webp", caption: "Aircraft Blueprint", alt: "The aircraft's Blueprint in the Unreal editor, with its components, variables for thrust, speed, elevation and rotation, and default values", fit: "contain" },
      { group: "Unreal", src: "assets/img/projects/nexo-vehicle-configurator/gallery-09-city-blockout.webp", caption: "City block-out", alt: "A blocked-out city of coloured towers in Blender, used as the setting for the aircraft" }
    ],

    demo: null,

    video: {
      youtubeId: "78AXZYVV9Jg",
      top: true,
      poster: "assets/img/projects/nexo-vehicle-configurator/poster-video.webp",
      title: "Vehicle customizer and VTOL flight controller"
    }
  },

  {
    slug: "shaver-stand-configurator",
    title: "Shaver Stand Configurator",
    short: "Shaver Configurator",
    category: "Dev projects",
    year: "TODO",
    tagline: "A product configurator in Unreal Engine for my 3D-printed shaver stand.",
    summary:
      "A real-time configurator for the Shaver Stand, set in a bathroom scene in Unreal Engine. " +
      "An on-screen menu swaps the stand between eight finishes, from Lemon and Galaxy Blue to " +
      "Chromy Chrome and Carbon Fibre, and adds or removes the OneBlade and shaver it holds, " +
      "while the camera moves around the sink. The scene also has weather and time-of-day controls.",

    role: "TODO",
    contributions: [
      "Product configurator built in Unreal Engine",
      "Eight material finishes, swapped at runtime from an on-screen menu",
      "OneBlade and shaver add-ons switched on and off",
      "Bathroom scene with weather and time-of-day controls",
      "The stand itself designed in CAD and 3D-printed (see the Shaver Stand project)"
    ],
    platform: "PC",
    teamSize: "TODO",
    length: "TODO",
    engine: "Unreal Engine",
    tools: ["SolidWorks", "Substance 3D", "TODO — Blueprints / C++?"],

    links: [
      { label: "The Shaver Stand project", url: "shaver-stand.html" }
    ],

    hero: {
      type: "video",
      src: "assets/video/shaver-stand/configurator.mp4",
      poster: "assets/img/projects/shaver-stand-configurator/hero.webp",
      alt: "Clip: the shaver stand in a bathroom scene in Unreal Engine, switching between colours and between the OneBlade and shaver add-ons from an on-screen menu"
    },
    thumb: "assets/img/projects/shaver-stand-configurator/thumb.webp",

    breakdown: [],

    gallery: [
      { group: "Finishes", src: "assets/img/projects/shaver-stand-configurator/gallery-01-galaxy-blue.webp", caption: "Galaxy Blue, OneBlade only", alt: "The stand in a glossy dark blue finish on the marble counter, holding only the OneBlade, with the colour and add-on menu in the corner" },
      { group: "Finishes", src: "assets/img/projects/shaver-stand-configurator/gallery-02-chromy-chrome.webp", caption: "Chromy Chrome", alt: "The stand in a mirror-chrome finish beside the brass sink, holding the OneBlade, with the menu showing Chromy Chrome selected" }
    ],

    demo: null,
    video: null
  },

  /* ---------------------------------------------------------------- 03 --- */
  {
    slug: "lamp-configurator",
    hidden: true,   /* off the site for visitors for now; delete this line to bring it back */
    title: "Lamp Product Configurator",
    category: "Dev projects",
    year: "TODO",
    tagline: "A browser-based product configurator with studio lighting and post-processing.",
    summary:
      "A Three.js product configurator built for the web: physically-based studio lighting with " +
      "PMREM-filtered environments, a post-processing stack, multiple material slots per product, " +
      "and interior room scenes so the lamp can be judged in context rather than in a void.",

    role: "TODO",
    contributions: [
      "Studio lighting setup with PMREM-filtered environment maps",
      "Post-processing pipeline",
      "Multi-slot material system for finishes, shades and fittings",
      "Interior room scenes for in-context presentation",
      "TODO — add anything else you owned on this project"
    ],
    platform: "Web (desktop + mobile browsers)",
    teamSize: "TODO",
    length: "TODO",
    engine: "Three.js / WebGL",
    tools: ["JavaScript", "GLSL", "glTF", "TODO — DCC apps", "TODO — build tooling"],

    hero: {
      type: "image",
      src: "assets/img/projects/lamp-configurator/hero.svg",
      poster: "assets/img/projects/lamp-configurator/hero.svg",
      alt: "TODO — lamp configurator hero shot"
    },
    thumb: "assets/img/projects/lamp-configurator/thumb.svg",

    breakdown: [
      {
        heading: "Getting studio lighting into a browser",
        body: [
          "The lighting is built around PMREM-prefiltered environment maps, which give the lamp " +
          "correct roughness-dependent reflections without the cost of real-time probes. The " +
          "result is closer to a product photographer softbox setup than to typical real-time " +
          "lighting.",
          "TODO — describe your HDRI setup, tone mapping choice, and how you balanced fidelity " +
          "against load time and mobile GPU budgets."
        ]
      },
      {
        heading: "Material slots",
        body: [
          "Each product is split into independently configurable slots — shade, frame, fitting, " +
          "cable — so combinations multiply out from a small set of authored materials instead of " +
          "requiring a baked variant per combination.",
          "TODO — how many slots and materials, and how the configuration state is stored and " +
          "shared via URL."
        ]
      },
      {
        heading: "Room scenes",
        body: [
          "TODO — describe the interior scenes, how the lamp is placed and lit within them, and " +
          "how you kept them cheap enough to load alongside the product."
        ]
      }
    ],

    gallery: [
      { src: "assets/img/projects/lamp-configurator/gallery-01.svg", alt: "TODO", caption: "TODO — studio view" },
      { src: "assets/img/projects/lamp-configurator/gallery-02.svg", alt: "TODO", caption: "TODO — material variants" },
      { src: "assets/img/projects/lamp-configurator/gallery-03.svg", alt: "TODO", caption: "TODO — interior room scene" },
      { src: "assets/img/projects/lamp-configurator/gallery-04.svg", alt: "TODO", caption: "TODO — post-processing before / after" },
      { src: "assets/img/projects/lamp-configurator/gallery-05.svg", alt: "TODO", caption: "TODO — UI detail" },
      { src: "assets/img/projects/lamp-configurator/gallery-06.svg", alt: "TODO", caption: "TODO — mobile view" }
    ],

    demo: {
      url: "demos/lamp-configurator/index.html",
      poster: "assets/img/projects/lamp-configurator/poster-demo.svg",
      note: "Runs in your browser. Requires WebGL — best on a desktop GPU."
    },

    video: null
  },

  /* ---------------------------------------------------------------- 04 --- */
  {
    slug: "audio-visualizer",
    title: "Audio Visualizer",
    category: "Dev projects",
    year: "2025",
    tagline: "A multi-mode audio visualizer with an automatic VJ, packaged as a desktop app.",
    summary:
      "An audio-reactive visualizer combining Canvas 2D and Three.js, with several distinct visual " +
      "modes, bloom and post-processing, and an Auto-VJ that drives mode and parameter changes " +
      "from the music itself. Packaged with Electron so it runs as a standalone desktop app.",

    role: "Solo developer",
    contributions: [
      "Multiple visual modes across Canvas 2D and Three.js",
      "Auto-VJ system driving transitions and parameters from audio analysis",
      "Bloom and post-processing pipeline",
      "Electron packaging for standalone desktop distribution",
      "TODO — add anything else you owned on this project"
    ],
    platform: "PC + web",
    teamSize: "Solo",
    length: "TODO",
    engine: "Canvas 2D + Three.js",
    tools: ["JavaScript", "Web Audio API", "GLSL", "Electron"],

    hero: {
      type: "image",
      src: "assets/img/projects/audio-visualizer/hero.webp",
      poster: "assets/img/projects/audio-visualizer/hero.webp",
      alt: "The visualizer running: a white faceted 3D blob in the centre, the control panel on the right and the playback buttons along the bottom"
    },
    thumb: "assets/img/projects/audio-visualizer/thumb.webp",

    breakdown: [
      {
        heading: "Auto-VJ",
        body: [
          "The Auto-VJ listens to the audio analysis stream and decides when to change mode, when " +
          "to push parameters, and when to hold — so an unattended session stays visually varied " +
          "and stays in time with the music instead of cycling on a timer.",
          "TODO — describe what the analysis actually measures (band energy, onset detection, BPM) " +
          "and the rules that turn that into visual decisions."
        ]
      },
      {
        heading: "Two renderers, one app",
        body: [
          "Some modes are cheaper and sharper in Canvas 2D; others need real 3D and a post stack. " +
          "The visualizer runs both and shares a single analysis layer between them.",
          "TODO — explain how you handled switching between renderers without dropping frames."
        ]
      },
      {
        heading: "Shipping it as a desktop app",
        body: [
          "TODO — why Electron, what it enabled (system audio capture? fullscreen output? " +
          "multi-monitor?), and what packaging or performance problems you had to solve."
        ]
      }
    ],

    gallery: [
      { src: "assets/img/projects/audio-visualizer/gallery-01.svg", alt: "TODO", caption: "TODO — visual mode 1" },
      { src: "assets/img/projects/audio-visualizer/gallery-02.svg", alt: "TODO", caption: "TODO — visual mode 2" },
      { src: "assets/img/projects/audio-visualizer/gallery-03.svg", alt: "TODO", caption: "TODO — visual mode 3" },
      { src: "assets/img/projects/audio-visualizer/gallery-04.svg", alt: "TODO", caption: "TODO — bloom / post-processing detail" },
      { src: "assets/img/projects/audio-visualizer/gallery-05.svg", alt: "TODO", caption: "TODO — Auto-VJ control panel" },
      { src: "assets/img/projects/audio-visualizer/gallery-06.svg", alt: "TODO", caption: "TODO — desktop app window" }
    ],

    demo: {
      url: "https://swlportfolio.com/Audio_Visualizer/",
      top: true,
      poster: "assets/img/projects/audio-visualizer/poster-demo.webp",
      note: "Plays audio. Your browser may ask for microphone access if you use live input."
    },

    video: {
      youtubeId: "TODO",
      poster: "assets/img/projects/audio-visualizer/poster-video.svg",
      title: "TODO — visualizer reel"
    }
  },

  /* ---------------------------------------------------------------- 05 --- */
  {
    slug: "vr-physics-character",
    title: "VR Physics Character",
    category: "Game dev",
    year: "TODO",
    tagline: "A physics-based VR game demo in Unreal Engine, with climbing, bow shooting and AI-driven shop staff.",
    summary:
      "A VR demo in Unreal Engine built around a physics-based character: the body is a physics rig that walks on a rolling ball and climbs with constrained hands. It spans three levels: a product-development office, a shop staffed by ChatGPT-driven NPCs, and an obstacle course.",

    role: "TODO",
    contributions: [
      "A physics rig for the player’s body, with a ball roller for the feet",
      "Hand constraints that let the player climb",
      "A three-part animation setup with a Control Rig for arm and leg IK",
      "NPCs driven by ChatGPT, each with their own knowledge, personality, voice and memory",
      "Three levels: an office, a shop and an obstacle course"
    ],
    platform: "VR (Oculus)",
    teamSize: "TODO",
    length: "TODO",
    engine: "Unreal Engine",
    tools: ["Blueprints", "Blender", "Substance 3D", "ChatGPT API"],

    links: [
      { label: "On ArtStation", url: "https://www.artstation.com/artwork/PX1E0B" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/vr-physics-character/hero.webp",
      poster: "assets/img/projects/vr-physics-character/hero.webp",
      alt: "The VR demo's product-development office level: desks, shelves, sofas and interactive objects"
    },
    thumb: "assets/img/projects/vr-physics-character/thumb.webp",

    breakdown: [
      {
        heading: "A physical body",
        body: [
          "The character is physics-based, with primitives for collision. A physics rig makes the body physical so the player can move around in the world, and a ball roller under the feet drives the walk animation. The ball has high friction, high angular damping and quick acceleration, so it feels as snappy as a normal character."
        ]
      },
      {
        heading: "Hands and climbing",
        body: [
          "The hands have two constraints. One links them to the whole body, so the player can climb and the body follows the hands. The other stops the hands from affecting the body, so the hands on their own cannot move the player around unless they are holding something."
        ]
      },
      {
        heading: "Animation on top of physics",
        body: [
          "The avatar uses the UE4 mannequin skeleton, so any skeletal mesh on that skeleton can be swapped in. The animation is built in three parts: the lower body (walking and the base pose), the hands (fingers and custom hand-interaction animations), and a Control Rig that does IK for the arms and legs and keeps the body’s parts connected.",

          "It is built on a mix of Unreal’s VR template, a lot of my own work and various Blueprints."
        ]
      },
      {
        heading: "Three levels",
        body: [
          "The first level is a product-development office where the player can draw, build and dress up. The second is a shop with AI employees. The third is an obstacle course with climbing, jumping, a roller coaster, bow and arrow shooting and minigolf."
        ]
      },
      {
        heading: "AI shop staff",
        body: [
          "The shop level doubles as a VR training simulation for working in a shop: the player picks goods from the shelves, finds products, works the till and talks to the staff, all with hand-based interactions and no menus or HUD.",

          "The staff are driven by a ChatGPT-based model, and each NPC is stored with its own knowledge, personality and voice. They remember items bought or asked about earlier, refer back to earlier conversations in the same session, change how they behave based on the player, and ask open questions. A returning customer might be told: “Last time I recommended this pizza — do you have it in another flavour now?”"
        ]
      }
    ],

    gallery: [
      { group: "Levels", src: "assets/img/projects/vr-physics-character/gallery-01-office-level.webp", caption: "Office level", alt: "The VR demo's product-development office level: desks, shelves, sofas and interactive objects" },
      { group: "Levels", src: "assets/img/projects/vr-physics-character/gallery-03-office-blockout.webp", caption: "Block-out and lighting", alt: "Block-out and light placement for the product-design office level" },
      { group: "Levels", src: "assets/img/projects/vr-physics-character/gallery-06-island.webp", caption: "Island and obstacle course", alt: "The island with the shop, houses and the obstacle course" },
      { group: "Product design", src: "assets/img/projects/vr-physics-character/gallery-07-product-design-studio.webp", caption: "Studio with the Hypersonic as a hologram", alt: "The VR product design studio: a large glowing blue hologram of the cutting tool under the ceiling, a sketch of it on a wall screen, and models of it on a table" },
      { group: "Product design", src: "assets/img/projects/vr-physics-character/gallery-08-product-design-hand.webp", caption: "Holding the Hypersonic cutting tool in VR", alt: "A virtual hand holding a white and green model of the cutting tool with BOSCH and HyperSonic lettering, above a wooden table with other models on it" },
      { group: "Physics body", src: "assets/img/projects/vr-physics-character/gallery-02-physics-rig.webp", caption: "Physics body", alt: "The character's physics body in Unreal: the mannequin built from collision shapes" },
      { group: "Scenarios", src: "assets/img/projects/vr-physics-character/gallery-04-creating-products.webp", caption: "Creating products in VR", alt: "Creating products in VR in the office level" },
      { group: "Scenarios", src: "assets/img/projects/vr-physics-character/gallery-05-exercise.webp", caption: "Exercise scenario", alt: "An exercise scenario in the VR demo" }
    ],

    demo: null,

    video: {
      youtubeId: "NgXfwg5_DqY",
      top: true,
      poster: "assets/img/projects/vr-physics-character/poster-NgXfwg5_DqY.webp",
      title: "AI employees in the shop"
    },

    videos: [
      { youtubeId: "IQFIzMdZpx4", poster: "assets/img/projects/vr-physics-character/poster-IQFIzMdZpx4.webp", title: "Physics-based pawn, obstacles, games and more",
        chapters: [
          { at: "0:00", label: "Bow and arrow" },
          { at: "0:23", label: "Minigolf" },
          { at: "0:37", label: "Roller coaster" },
          { at: "1:15", label: "Obstacle course" },
          { at: "3:00", label: "Discover new islands" }
        ] },
      { youtubeId: "hZOvP8AEWc0", top: true, poster: "assets/img/projects/vr-physics-character/poster-hZOvP8AEWc0.webp", title: "VR levels (WIP): climbing, drawing and more",
        chapters: [
          { at: "0:20", label: "Gym" },
          { at: "2:50", label: "Building system" },
          { at: "5:20", label: "Product design drawing" },
          { at: "6:50", label: "Immersive Experience" }
        ] }
    ]
  },

  /* The simulation side of the VR project: same build and videos as VR Physics
     Character, told for the engineering side. Its pictures live in that folder. */
  {
    slug: "vr-simulation",
    title: "VR Simulation",
    category: "Simulation",
    year: "TODO",
    tagline: "A product design studio, shop training with AI staff and a fully physical body, simulated in VR with Unreal Engine.",
    summary:
      "A VR simulation in Unreal Engine where everything is done with the hands, with no menus or HUD in the shop. One level is a studio for drawing and handling product designs, one trains working in a shop with ChatGPT-driven staff, and one is an obstacle course that puts the physics-based body to work.",

    role: "TODO",
    contributions: [
      "A product design studio where designs can be drawn, built and held in VR",
      "A shop training simulation: finding goods, working the till and talking to the staff",
      "Staff driven by ChatGPT, each with their own knowledge, personality, voice and memory",
      "A physics rig for the player’s body, with hand constraints for gripping and climbing"
    ],
    platform: "VR (Oculus)",
    teamSize: "TODO",
    length: "TODO",
    engine: "Unreal Engine",
    tools: ["Blueprints", "Blender", "Substance 3D", "ChatGPT API"],

    links: [
      { label: "The VR Physics Character project", url: "vr-physics-character.html" },
      { label: "The Hypersonic cutting tool", url: "hypersonic-cutting-tool.html" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/vr-physics-character/gallery-07-product-design-studio.webp",
      poster: "assets/img/projects/vr-physics-character/gallery-07-product-design-studio.webp",
      aspect: "2000 / 1102",
      alt: "The VR product design studio: a large glowing blue hologram of the cutting tool under the ceiling, a sketch of it on a wall screen, and models of it on a table"
    },
    thumb: "assets/img/projects/vr-simulation/thumb.webp",

    breakdown: [
      {
        heading: "Product design in VR",
        body: [
          "The product design studio is a place to sketch on the wall screens, build, and look at a design at full size or larger. The Hypersonic cutting tool hangs there as a hologram and lies on the table as models that can be picked up and turned in the hand."
        ]
      },
      {
        heading: "Drawing",
        body: [
          "The pens are objects the player picks up and holds, with a hand pose made to fit the grip. They draw on the wall screens, on top of a sketch or on a blank board, and directly on a 3D model held in the other hand.",

          "Drawing starts from a physics hit. The marker’s Blueprint checks that the contact point is inside a sphere around the tip, so only the tip draws, then runs a short line trace through the surface to find the exact spot. The force of the hit sets the brush size, so pressing harder gives a thicker line.",

          "The Brush Component turns those hits into strokes. The first hit on a surface leaves a single brush mark. As long as the next hit comes within 0.2 seconds and the pen has moved, it draws a line from the last point to the new one, going from the old brush size to the new. That keeps a stroke connected when the pen moves fast. After a longer pause, the stroke ends and a new one starts.",

          "The surface is a component with its own canvas. When the level starts it creates a render target, clears it and feeds it into the surface’s material, so whatever is drawn on the canvas shows up on the object. It can also start with a picture already on it, such as a sketch to draw on top of.",

          "The drawing Blueprints are edited by me, and inspired by other Unreal projects and YouTube tutorials."
        ]
      },
      {
        heading: "Training for work in a shop",
        body: [
          "The shop level is a training simulation. The player picks goods from the shelves, finds products, works the till and talks to the staff, all with hand-based interactions.",

          "The staff are driven by a ChatGPT-based model, and each one is stored with its own knowledge, personality and voice. They remember items bought or asked about earlier, refer back to earlier conversations in the same session, and change how they behave based on the player."
        ]
      },
      {
        heading: "Simulating the body",
        body: [
          "The player’s body is a physics rig with primitives for collision. A ball under the feet drives the walking, with high friction, high angular damping and quick acceleration so it responds like a normal character.",

          "The hands have two constraints. One links them to the whole body, so the body follows when the player climbs. The other keeps the hands from moving the player around unless they are holding something."
        ]
      },
      {
        heading: "Use of AI",
        body: [
          "No AI was used to develop the simulation. The only AI in it is the ChatGPT-based model that drives the NPCs in the shop."
        ]
      }
    ],

    gallery: [
      { group: "Product design", src: "assets/img/projects/vr-physics-character/gallery-08-product-design-hand.webp", caption: "Holding the Hypersonic cutting tool in VR", alt: "A virtual hand holding a white and green model of the cutting tool with BOSCH and HyperSonic lettering, above a wooden table with other models on it" },
      { group: "Drawing", src: "assets/img/projects/vr-simulation/gallery-01-pen-grip.webp", caption: "The pen and its hand pose in Unreal", alt: "The Unreal viewport with a red pen held in a white robot-like hand, the fingers closed around it, and a wireframe sphere around the pen tip" },
      { group: "Drawing", src: "assets/img/projects/vr-simulation/gallery-02-pen-grip-below.webp", caption: "The grip from below", alt: "The same red pen and white robot-like hand seen from below, with the thumb and fingers closed around the pen and a wireframe sphere around its tip" },
      { group: "Drawing", src: "assets/img/projects/vr-physics-character/gallery-04-creating-products.webp", caption: "Drawing on the wall screen and on a model", alt: "Four views from the studio: the wall screens with a sketch of the cutting tool, a hand drawing in red on a screen, the finished tool held in a hand, and a hand drawing on a white model" },
      { group: "Drawing", fit: "contain", src: "assets/img/projects/vr-simulation/gallery-03-marker-blueprint.webp", caption: "Blueprint for the drawing marker. The pen’s colour is set by adjusting a linear colour variable. That colour sets the primitive data vector for the root mesh and the brush colour for the Brush Component.", alt: "The marker's Blueprint graph in three parts: Grab, Set Colour, and drawing on hit with a line trace" },
      { group: "Drawing", fit: "contain", src: "assets/img/projects/vr-simulation/gallery-05-brush-blueprint.webp", caption: "Blueprint for the Brush Component. The first hit draws a single brush mark. Hits that follow within 0.2 seconds are joined to the last one with a line.", alt: "The Brush Component's event graph: TryDrawAtHit finds the drawing component on the object that was hit, then draws either one brush mark or a line from the last hit to the new one" },
      { group: "Drawing", fit: "contain", src: "assets/img/projects/vr-simulation/gallery-04-surface-blueprint.webp", caption: "Blueprint for the drawing surface", alt: "The event graph of BPC_DrawingComponent: on Begin Play it creates a material and a canvas render target, clears the canvas, links the two, and draws a default texture if there is one" },
      { group: "Physical interaction", src: "assets/img/projects/vr-physics-character/gallery-05-exercise.webp", caption: "Exercise scenario", alt: "Four views from the gym: a bag hanging from the ceiling, and virtual hands holding a dumbbell, a climbing hold and a barbell" },
      { group: "Physical interaction", src: "assets/img/projects/vr-physics-character/gallery-02-physics-rig.webp", caption: "The physics body", alt: "The character's physics body in Unreal: the mannequin built from collision shapes" },
      { group: "Levels", src: "assets/img/projects/vr-physics-character/gallery-03-office-blockout.webp", caption: "Block-out and lighting", alt: "Block-out and light placement for the product-design office level" },
      { group: "Levels", src: "assets/img/projects/vr-physics-character/gallery-06-island.webp", caption: "Island and obstacle course", alt: "The island with the shop, houses and the obstacle course" }
    ],

    demo: null,

    video: {
      youtubeId: "hZOvP8AEWc0",
      hero: true,          /* the video sits where the main picture would be */
      top: true,           /* and the other videos follow right under it */
      start: "5:20",
      poster: "assets/img/projects/vr-physics-character/gallery-08-product-design-hand.webp",
      title: "Product design in VR",
      chapters: [
        { at: "5:20", label: "Product design drawing" },
        { at: "6:50", label: "Immersive Experience" },
        { at: "2:50", label: "Building system" },
        { at: "0:20", label: "Gym" }
      ]
    },

    videos: [
      { youtubeId: "NgXfwg5_DqY", top: true, poster: "assets/img/projects/vr-physics-character/poster-NgXfwg5_DqY.webp", title: "Shop training with AI employees" },
      { youtubeId: "IQFIzMdZpx4", top: true, poster: "assets/img/projects/vr-physics-character/poster-IQFIzMdZpx4.webp", title: "Physics-based pawn, obstacles, games and more",
        chapters: [
          { at: "0:00", label: "Bow and arrow" },
          { at: "0:23", label: "Minigolf" },
          { at: "0:37", label: "Roller coaster" },
          { at: "1:15", label: "Obstacle course" },
          { at: "3:00", label: "Discover new islands" }
        ] }
    ]
  },

  /* ---------------------------------------------------------------- 06 --- */
  {
    slug: "cubois-escape",
    title: "Cuboi's Escape",
    category: "Browser games",
    year: "2025",
    tagline: "Sling Cuboi the cube through ten levels. A physics minigame in vanilla JavaScript, no libraries.",
    summary:
      "Sling Cuboi around a small boxed level to collect coins, ten levels deep. The physics is " +
      "a real rigid body: gravity, impulse contacts with restitution and friction, a quaternion " +
      "orientation. Every level after the first is generated; the coins buy colours, finishes " +
      "and faces for Cuboi in a small shop. Clear the tenth and there is a dance.",
    game: "cubois-escape",

    role: "Design, physics, voiceover",
    contributions: [
      "Rigid-body integrator: semi-implicit Euler at 240 Hz, quaternion orientation, impulse contacts with Coulomb friction",
      "Contact generation from the cube's corners against every box and each box's corners against the cube",
      "Canvas 2D renderer in the style of Blender's viewport: perspective camera, solid shading, selection outline, painter's ordering by separating axis",
      "Slingshot input with a predicted arc, orbit camera, air jump and air sling",
      "Procedural level generator, combo scoring, a gem, and a shop persisted in localStorage"
    ],
    platform: "Web (desktop + mobile), Canvas 2D",
    teamSize: "1 (solo)",
    length: "TODO",
    engine: "None: vanilla JavaScript + Canvas 2D",
    tools: ["JavaScript", "Canvas 2D", "FL Studio"],

    hero: {
      type: "image",
      src: "assets/img/projects/cubois-escape/thumb.svg",
      poster: "assets/img/projects/cubois-escape/thumb.svg",
      alt: "Cuboi, a cube with a face, on a grey level with a gold coin beside it"
    },
    thumb: "assets/img/projects/cubois-escape/thumb.svg",

    breakdown: [
      {
        heading: "The physics is real",
        body: [
          "The cube is a rigid body with mass, an inertia tensor and a quaternion orientation, " +
          "integrated at 240 Hz. Contacts are generated geometrically: each of the cube's eight " +
          "corners is tested against every box in the level, and each box's corners are tested " +
          "back against the cube in its own frame, so a corner landing on an edge resolves the " +
          "same way it does in a game engine.",
          "Contacts are resolved with sequential impulses: a normal impulse with restitution " +
          "(springy on the walls, dead on the floor), then Coulomb friction against the " +
          "post-impulse tangential velocity, four passes per step, followed by a positional " +
          "correction that pushes by the deepest penetration per axis rather than the sum. A " +
          "cube's inertia tensor is isotropic, so angular momentum and angular velocity stay " +
          "parallel and Euler's rotation equations collapse to a constant spin between contacts."
        ]
      },
      {
        heading: "Drawing without a GPU",
        body: [
          "Everything is Canvas 2D. Boxes are convex, so only front-facing faces are drawn and " +
          "they never overlap each other; the order between objects comes from a separating-axis " +
          "test on their bounding boxes, turned into a draw order with a topological sort. The " +
          "look is Blender's viewport: a studio light, the orange outline on the selected object, " +
          "a grid floor with the red and green axes. Coins and the gem get a shadow and a pin down " +
          "to whatever is under them so height reads at a glance in perspective.",
          "The whole thing pauses off-screen and when the tab is hidden, caps at 2x pixel density, " +
          "and draws one static frame for visitors with reduced motion on."
        ]
      },
      {
        heading: "Levels, coins, shop",
        body: [
          "Level one is hand-placed; the nine after it are generated with more and taller " +
          "blocks and higher coins. Coins caught within a second of each other chain into a " +
          "combo, and each level hides a gem worth five somewhere awkward. The coins are money: " +
          "the shop sells colours, finishes, outlines, faces and a few gameplay extras, and the " +
          "wallet, purchases and level number persist between visits. Clear level ten and Cuboi " +
          "escapes: a night sky, fireworks, and a dance."
        ]
      },
      {
        heading: "Audio",
        body: [
          "I recorded all the voiceovers myself. Cuboi speaks with a perfect Sandnes accent, " +
          "as you can probably tell, haha. The music is my own too, made in FL Studio."
        ]
      }
    ],

    gallery: [
      { src: "assets/img/projects/cubois-escape/gallery-01.svg", alt: "TODO", caption: "TODO — Cuboi mid-flight" },
      { src: "assets/img/projects/cubois-escape/gallery-02.svg", alt: "TODO", caption: "TODO — the shop with a decorated cube" },
      { src: "assets/img/projects/cubois-escape/gallery-03.svg", alt: "TODO", caption: "TODO — a generated level, high number" }
    ],

    demo: null,
    video: null
  },

  {
    slug: "superdiver",
    title: "Superdiver Underwater Scooter",
    short: "Superdiver",
    category: "Physical products",
    year: "2022",
    tagline: "An electric underwater scooter with fold-out handles that double as footrests, developed for a master’s course at NMBU.",
    summary: "Superdiver is an underwater scooter developed for the TIP300 master’s course at NMBU. It was designed in SolidWorks around its electronics and 3D-printed at home in PLA+ and PETG, is steered with a waterproof Bluetooth controller, and can be held by hand or attached to the feet.",

    role: "TODO",
    contributions: [
      "The full product development process, from idea and concept selection to production documentation",
      "Design in SolidWorks around the motor, battery, ESC, antenna and switch",
      "CFD simulation in SolidWorks, plus strength and FEM analysis",
      "3D-printed prototypes (FDM and SLA) in PLA+, PETG and TPU",
      "External concept testing with experts and potential users",
      "Logo designed in Photopea, plus visual identity, packaging and marketing material"
    ],
    platform: "Physical product",
    teamSize: "TODO",
    length: "4 months",
    engine: "SolidWorks",
    tools: ["Ansys", "Blender", "Photopea"],

    metrics: [
      { label: "Motor", value: "1200 W" },
      { label: "Battery", value: "36 V, 5.8 Ah (10S2P Li-ion)" },
      { label: "Drag at 2.5 m/s (CFD)", value: "92 N, down from 101 N" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/superdiver/hero-black.webp",
      poster: "assets/img/projects/superdiver/hero-black.webp",
      aspect: "1833 / 1186",
      alt: "A render of the glossy black Superdiver scooter on a black background: domed body with the SuperDiver logo and red clips, footplates with straps folded out on both sides, the controller display on the right and the perforated propeller guard below"
    },
    thumb: "assets/img/projects/superdiver/thumb.webp",
    cover: {
      src: "assets/img/projects/superdiver/cover-black.webp",
      width: 2194,
      height: 1186,
      ink: "#ffffff",
      alt: "A render of the glossy black Superdiver scooter on a black background: domed body with the SuperDiver logo and red clips, footplates with straps folded out on both sides, the controller display on the right and the perforated propeller guard below",
      title: [
        { logo: "assets/img/projects/superdiver/cover-symbol.webp", alt: "", width: 480, height: 586, symbol: true },
        { logo: "assets/img/projects/superdiver/cover-wordmark.webp", alt: "Superdiver", width: 1200, height: 180, tint: true },
        "Underwater", "Scooter"
      ],
      line: "An electric scooter for the water, held by hand or strapped to the feet"
    },

    /* The story on one grey board. The ground is the render's own background, so it has no edge. */
    board: {
      ground: "#c2c4ce",
      steps: [
        {
          heading: "It started as a sketch",
          text: "Battery and electronics in a sealed tube, the motor below, and a platform on each side for hands or feet. The blue lines are water drawn past the motor to cool it.",
          pics: [{ src: "assets/img/projects/superdiver/board-sketch.webp", width: 1500, height: 1541, ink: true, alt: "An early digital sketch of the scooter with handwritten Norwegian labels for the lid, battery, ESC, switch, hand and foot grip, controller, motor, propeller and bottom cover, and blue lines for the water flow" }]
        },
        {
          heading: "The finished design",
          text: "The layout from the sketch, worked out in SolidWorks around the real parts.",
          wide: true, size: 0.64,
          pics: [{ src: "assets/img/projects/superdiver/board-design.webp", width: 1019, height: 944, alt: "A render of the finished black scooter from the front, with the platforms folded out, one of them with a foot strap and the controller" }],
          notes: [
            { at: [42, 13], side: "left", label: "Lid sealed with TPU" },
            { at: [41, 36], side: "left", label: "Battery and electronics inside" },
            { at: [13.5, 60], side: "left", label: "Handle and footplate in one" },
            { at: [56, 25.5], side: "right", label: "GoPro mount" },
            { at: [88.5, 40], side: "right", label: "Controller with display" },
            { at: [64, 83], side: "right", label: "Guard around the propeller" }
          ]
        },
        {
          heading: "Held by hand or strapped to the feet",
          text: "The platforms fold out and work both ways, and the controller clips onto the handle.",
          wide: true,
          pics: [
            { src: "assets/img/projects/superdiver/gallery-31-concept-photo.webp", width: 2000, height: 1250, caption: "By hand (photo montage)", alt: "A photo montage of a snorkeller underwater being pulled by the black scooter, holding one platform in each hand" },
            { src: "assets/img/projects/superdiver/gallery-30-platform-feet.webp", width: 789, height: 619, caption: "On the feet", alt: "A render from above of a figure standing on the two platforms, the blue-shoed feet strapped in on either side of the black scooter body, with the controller on the right handle" }
          ]
        },
        {
          heading: "Less drag",
          text: "Flow simulation in SolidWorks at 2.5 m/s. From the first concept model to the final design, drag went from about 101 N to 92 N.",
          flip: true,
          pics: [{ src: "assets/img/projects/superdiver/board-flow.webp", width: 1300, height: 980, alt: "CFD simulation of water flow around the scooter, coloured by velocity" }]
        },
        {
          heading: "Every part",
          text: "Most of it is 3D-printed. The motor, battery and electronics are bought parts.",
          wide: true, size: 0.56,
          pics: [{ src: "assets/img/projects/superdiver/board-exploded.webp", width: 1400, height: 2524, alt: "An exploded view of the scooter's parts from top to bottom: lid, battery and electronics, tube, base with platforms and straps, motor and propeller housing, propeller and bottom guard" }],
          notes: [
            { at: [35.5, 19], side: "left", label: "Battery and electronics" },
            { at: [3, 38.8], side: "left", label: "Foot straps" },
            { at: [1, 52.5], side: "left", label: "Platform" },
            { at: [49, 2.5], side: "right", label: "Lid" },
            { at: [50.5, 32.8], side: "right", label: "Tube" },
            { at: [99, 38.5], side: "right", label: "Controller" },
            { at: [50, 69], side: "right", label: "Motor and propeller housing" },
            { at: [52.5, 87], side: "right", label: "Propeller" },
            { at: [56, 94], side: "right", label: "Bottom guard" }
          ]
        }
      ]
    },

    breakdown: [
      {
        heading: "From idea to production documentation",
        body: [
          "The project follows a complete, iterative product development process. It starts with idea development and concept selection based on feasibility, market, competition and demand, then sketches and several concept alternatives, a definition of the key functions and an evaluation of the concepts. The early sketches already worked out the forces on the handles and base, and planned for the water flowing past to cool the motor.",

          "The chosen concept was developed further in 3D CAD, with 3D-printed prototypes for functional verification and early testing. Compared with the first concept model, the final design cut drag in the CFD simulation at 2.5 m/s from about 101 N to 92 N (around 9 %), and the footholds were reshaped so they can also be held with the hands. At 2.5 m/s, 92 N of drag takes about 230 W to overcome, roughly a fifth of the 1200 W motor, which leaves plenty of power for pulling the diver as well. Material selection, strength and FEM analyses and environmental requirements shaped a more detailed, production-ready design. The project ends with a production plan, technical documentation, a visual identity, packaging and marketing material."
        ]
      },
      {
        heading: "Function analysis",
        body: [
          "The function analysis starts from the product’s main goal, pushing a person efficiently through water, and breaks it into three main functions. Handling covers how it is held and used with hands or feet, and sets the ergonomics and shape. Power control covers how the user sets speed and power, including selectable speed steps. Propulsion covers the propeller and the choice of motor.",

          "Each function is tied to a concrete part: handle, core, motor housing, battery and electronics housing, control switches and motor, so every component is developed with a clear link to what it is for."
        ]
      },
      {
        heading: "Designed around the electronics",
        body: [
          "The scooter was designed in SolidWorks around its electronic parts: a motor from Flipsky made for use in water, combined with the battery, ESC, antenna and switch. It was 3D-printed at home in PLA+ and PETG on a Creality Ender 3 V2.",

          "The lid is sealed with TPU and closes with a screw-and-lock mechanism to keep the water out. There is room for the feet, so it can be strapped to them, or it can be held by hand, since the controller mounts on the combined handle and footplate. It is steered with a waterproof Bluetooth controller."
        ]
      },
      {
        heading: "Key features",
        body: [
          "Swappable batteries, a guard around the propeller, GoPro mounts, and retractable handles that double as footrests. Off-the-shelf parts keep the cost down, and the printed parts are made with both FDM and SLA."
        ]
      },
      {
        heading: "External concept testing",
        body: [
          "The concept was validated with experts and potential users. An expert group with backgrounds in engineering and materials technology assessed the construction, materials and production choices, while water-sports enthusiasts gave input on the features they wanted and the market potential.",

          "Testing covered handling in and out of the water, the user experience (speed, run time and ergonomics), design and weight, and technical and economic realism. The key findings: flexible control by hands or feet was a clear strength; users prioritised high performance, low weight and looks; and the experts recommended existing electronics to cut cost and risk. The findings were used to adjust the design priorities."
        ]
      }
    ],

    gallery: [
      { group: "Render", src: "assets/img/projects/superdiver/gallery-01-render-green.webp", caption: "Render: green", alt: "A render of the scooter in metallic green, with the handles folded out" },
      { group: "Render", src: "assets/img/projects/superdiver/gallery-02-render-red.webp", caption: "Render: red", alt: "A render of the scooter in red" },
      { group: "Render", src: "assets/img/projects/superdiver/gallery-03-render-blue.webp", caption: "Render: blue", alt: "A render of the scooter in blue, with a large number 10 on the body" },
      { group: "Render", src: "assets/img/projects/superdiver/gallery-04-render-white.webp", caption: "Render: white", alt: "A render of the scooter in white with green lights" },
      { group: "Render", src: "assets/img/projects/superdiver/gallery-05-render-grey.webp", caption: "Footplates folded out", alt: "A grey render of the scooter standing upright with the footplates folded out", fit: "contain" },
      { group: "Render", src: "assets/img/projects/superdiver/gallery-06-render-front.webp", caption: "Front and propeller guard", alt: "A render of the scooter from the front: the perforated propeller guard and the two handles" },
      { group: "Platform", src: "assets/img/projects/superdiver/gallery-21-display-footplate.webp", caption: "Footplate, strap and controller display", alt: "Close-up render of the footplate with its strap and lattice grip, and the controller display showing speed" },
      { group: "Platform", src: "assets/img/projects/superdiver/gallery-29-platform-render.webp", caption: "The platform with the controller fitted", alt: "A grey render of one platform on white: a lattice footplate with two straps and a heel cup, an oval handle, and the controller with its display clipped on", fit: "contain" },
      { group: "Platform", src: "assets/img/projects/superdiver/gallery-07-handle-renders-sharp.webp", caption: "The platform from four sides", alt: "Renders of the handle and footplate from several angles", fit: "contain" },
      { group: "Parts", src: "assets/img/projects/superdiver/gallery-25-motor.webp", caption: "Waterproof brushless motor", fit: "contain", alt: "The black waterproof brushless motor with its threaded output shaft and three motor leads with bullet connectors" },
      { group: "Parts", src: "assets/img/projects/superdiver/gallery-24-esc.webp", caption: "Flipsky ESC", fit: "contain", alt: "The Flipsky FSESC motor controller with its power leads and connector cables" },
      { group: "Parts", src: "assets/img/projects/superdiver/gallery-22-battery.webp", caption: "Battery pack", fit: "contain", alt: "The 10S2P lithium-ion battery pack with its charging plug and XT60 connector" },
      { group: "Parts", src: "assets/img/projects/superdiver/gallery-23-receiver.webp", caption: "Receiver and antenna", fit: "contain", alt: "The wrapped wireless receiver with its antenna lead and servo-style connector" },
      { group: "Prototype", src: "assets/img/projects/superdiver/gallery-14-print-base.webp", caption: "Printed base and clips", alt: "The 3D-printed base with its locking clips" },
      { group: "Prototype", src: "assets/img/projects/superdiver/gallery-15-print-assembly.webp", caption: "Assembly and wiring", alt: "The printed parts being assembled, with wiring and the white handles" },
      { group: "Prototype", src: "assets/img/projects/superdiver/gallery-16-print-propeller-guard.webp", caption: "Propeller guard", alt: "The printed propeller guard with the white propeller inside" },
      { group: "Prototype", src: "assets/img/projects/superdiver/gallery-17-print-motor-housing.webp", caption: "Motor housing", alt: "The printed motor housing and guard with its cable" },
      { group: "Prototype", src: "assets/img/projects/superdiver/gallery-18-print-standing.webp", caption: "Assembled prototype", alt: "The assembled black prototype standing upright with white handles", fit: "contain" },
      { group: "Prototype", src: "assets/img/projects/superdiver/gallery-19-foot-mounted.webp", caption: "Mounted on the feet", alt: "A figure with the scooter attached to the feet", fit: "contain" },
      { group: "CAD", src: "assets/img/projects/superdiver/gallery-26-first-concept-cad.webp", caption: "First concept model", alt: "The first Superdiver concept as a SolidWorks assembly: a domed battery tube, lattice footplates on each side and a perforated propeller guard, with the feature tree on the left", fit: "contain" },
      { group: "CAD", video: "assets/video/superdiver/exploded-concept.mp4", caption: "First concept model: exploded view", poster: "assets/video/superdiver/exploded-concept-poster.webp", alt: "Clip: the first Superdiver concept model in SolidWorks coming apart and going back together: the domed cap and battery tube lift off, the footplates slide out to each side, and the propeller guard drops away from the motor and propeller" },
      { group: "Analysis", src: "assets/img/projects/superdiver/gallery-10-function-analysis.webp", caption: "Function analysis", alt: "Function analysis diagram: the main goal broken down into functions and parts", fit: "contain" },
      { group: "Analysis", video: "assets/video/superdiver/animation.mp4", caption: "CFD: flow trajectories", poster: "assets/video/superdiver/animation-poster.webp", alt: "Clip: SolidWorks Flow Simulation of water flowing past the scooter, with velocity-coloured flow trajectories around the body, footplates and propeller guard" },
      { group: "Analysis", src: "assets/img/projects/superdiver/gallery-20-goal-plot.webp", caption: "CFD goal plot: drag converged at about 92 N at 2.5 m/s", alt: "SolidWorks Flow Simulation goal plot: drag, average static pressure and two normal-force goals all marked achieved, with drag settling at about 92 N after around 108 iterations", fit: "contain" },
      { group: "Analysis", src: "assets/img/projects/superdiver/gallery-11-cfd-pressure.webp", caption: "CFD: pressure", alt: "CFD simulation in SolidWorks showing pressure on the scooter body" },
      { group: "Analysis", src: "assets/img/projects/superdiver/gallery-13-survey-results.webp", caption: "Survey results", alt: "Bar chart of questionnaire results from experts and hobby users", fit: "contain" },
      { group: "Concept", src: "assets/img/projects/superdiver/gallery-09-sketch.webp", caption: "Parts sketch", fit: "contain", alt: "Pencil sketch of the scooter's parts in a sketchbook" },
      { group: "Concept", src: "assets/img/projects/superdiver/gallery-27-concept-sketch-page.webp", caption: "Concept sketches: housing, base and water flow", alt: "Sketchbook page: dome shapes for the top cap, the battery and electronics housing, a lock latch, the base, a force diagram of the handle and base, and the propeller with blue arrows showing water flowing past to cool the motor", fit: "contain" },
      { group: "Report", src: "assets/img/projects/superdiver/gallery-28-report-cover.webp", caption: "Semester report, NMBU 2022", alt: "Cover of the SuperDiver semester report (Semesteroppgave 2022) from the Faculty of Science and Technology at NMBU, by Snorre Wiken Langfeldt", fit: "contain" }
    ],

    demo: null,
    video: null
  },

  {
    slug: "hypersonic-cutting-tool",
    title: "Hypersonic Cutting Tool",
    short: "Hypersonic",
    category: "Physical products",
    year: "TODO",
    tagline: "A Bosch-style electric handheld cutting tool, taken from sketches and a clay model to a working prototype in its own box.",
    summary: "Hypersonic is a self-initiated concept for an electric handheld cutting tool in Bosch’s handheld line, not affiliated with Bosch. It went from sketches, a clay model for the grip and concept drawings in Procreate to a SolidWorks model, a 3D-printed and painted shell with a working motor inside, and a printed retail box.",

    role: "Concept, design, CAD, visualisation and logo",
    contributions: [
      "Sketches and concept drawings in Procreate",
      "Ergonomics explored with a clay model",
      "SolidWorks model of the shell and the internal structure",
      "3D-printed PETG shell, painted with lacquer",
      "Soldered and installed the electronics: brushed DC motor, battery and control board",
      "Packaging designed in Photoshop, with a 3D-printed insert"
    ],
    platform: "Physical product",
    teamSize: "TODO",
    length: "TODO",
    engine: "SolidWorks",
    tools: ["Procreate", "Photoshop", "Blender", "Substance 3D"],

    metrics: [
      { label: "Battery", value: "3.7 V" },
      { label: "Motor rated", value: "12 V" },
      { label: "Motor speed (rated)", value: "10,000 rpm" },
      { label: "Max motor power (concept target)", value: "45 W" },
      { label: "Size", value: "185 × Ø36.6 mm" },
      { label: "Weight (concept target)", value: "260 g" }
    ],

    links: [
      { label: "On ArtStation", url: "https://www.artstation.com/artwork/49zGXk" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/hypersonic-cutting-tool/hero-desk.webp",
      poster: "assets/img/projects/hypersonic-cutting-tool/hero-desk.webp",
      alt: "A render of the Hypersonic cutting tool on a wooden workbench, with three spare blades, wood chips and a carved wooden figure"
    },
    thumb: "assets/img/projects/hypersonic-cutting-tool/thumb-desk.webp",
    cover: {
      src: "assets/img/projects/hypersonic-cutting-tool/gallery-21-render-full.webp",
      width: 1669, height: 875, ground: "#e4e5e9", strip: true, ink: "#14151a",
      alt: "The Hypersonic cutting tool on a pale background: green and black body, silver nose ring, red blade holder and a knife blade",
      title: [
        { logo: "assets/img/projects/hypersonic-cutting-tool/cover-logo.webp", alt: "Hypersonic", width: 1200, height: 411 },
        "Cutting", "Tool"
      ],
      line: "A handheld electric cutter, from clay model to working prototype",
      marks: "cutting-tool"
    },

    breakdown: [
      {
        heading: "From clay to shell",
        body: [
          "The shape started as sketches and a clay model to explore the grip, then concept drawings in Procreate. The first 3D model was printed in PLA to test ergonomics and looks. The final shell was printed in PETG from the SolidWorks model and painted with lacquer paint."
        ]
      },
      {
        heading: "Inside",
        body: [
          "The internal structure and parts were modelled in SolidWorks. I then soldered the electronics together and installed them in the shell: a brushed DC motor, a 3.7 V battery and a control board with a battery display, a power button and USB-C charging. The motor drives the blade at 10,000 rpm.",

          "The blade head mechanism is made of two washers, a pin, a spring and a main vibration pin that attaches to the blade at the front, held in place by a front fastening screw and its housing."
        ]
      },
      {
        heading: "Materials and colours",
        body: [
          "The material study covered red PETG, green PETG, semi-perforated PETG, dark textured PETG, brushed steel in dark and light, and a “sci-fi” panel as a vinyl decal."
        ]
      },
      {
        heading: "Packaging",
        body: [
          "The front of the box was designed in Photoshop, printed on sticker paper and applied to a cardboard box built to fit, with a 3D-printed insert to hold the tool. The box art is concept art, not a real retail product. The figures on the box are for the concept product, not the prototype."
        ]
      }
    ],

    gallery: [
      { group: "Render", src: "assets/img/projects/hypersonic-cutting-tool/gallery-01-render-workbench.webp", caption: "On the workbench", alt: "A render of the Hypersonic tool on a wooden workbench, with spare blades and carved wood" },
      { group: "Render", src: "assets/img/projects/hypersonic-cutting-tool/gallery-32-render-topview.webp", caption: "On the workbench, from above", alt: "A render of the Hypersonic cutting tool on a wooden workbench, seen from above, with spare blades, wood chips and a carved wooden figure", fit: "contain" },
      { group: "Render", src: "assets/img/projects/hypersonic-cutting-tool/gallery-02-render-annotated.webp", caption: "Features", alt: "An annotated render of the tool: blade, LED, power button, perforated plastic, battery indicator and USB-C port" },
      { group: "Render", src: "assets/img/projects/hypersonic-cutting-tool/gallery-21-render-full.webp", caption: "The whole tool", alt: "A render of the whole tool on a pale background: blade, red blade holder, silver nose ring, black perforated grip and green panel with the HyperSonic logo and battery indicator", fit: "contain" },
      { group: "Render", src: "assets/img/projects/hypersonic-cutting-tool/gallery-22-render-underside.webp", caption: "The underside, with a file blade fitted", alt: "A render of the underside of the tool on black: a flat file in the red blade holder, the lit LED on the silver nose ring, black perforated grips and a green panel with a crossed-out bin symbol, a CE mark and the Bosch name" },
      { group: "Render", src: "assets/img/projects/hypersonic-cutting-tool/gallery-19-render-slider.webp", caption: "Close-up: slider and perforated grip", alt: "A close render of the front of the tool: a black slider in a slot on the green stripe, perforated dark grip panels with white edging, a silver nose ring and the red blade holder" },
      { group: "Render", src: "assets/img/projects/hypersonic-cutting-tool/gallery-20-render-logo.webp", caption: "Close-up: the HyperSonic logo", alt: "A close render of the angular red and white HyperSonic logo on the textured green shell, with the edge of the green battery indicator on the right" },
      { group: "Render", src: "assets/img/projects/hypersonic-cutting-tool/gallery-23-render-cutting.webp", caption: "Close-up: the blade cutting into wood", alt: "A close render of the blade curling a shaving off a piece of wood, with the red blade holder and the lit LED on the silver nose ring" },
      { group: "Render", src: "assets/img/projects/hypersonic-cutting-tool/gallery-24-render-usbc.webp", caption: "Close-up: USB-C port and battery indicator", alt: "A close render of the back end of the tool: a USB-C port with its rubber flap open, a recessed silver-edged pocket with a small pin, and the green battery indicator", fit: "contain" },
      { group: "Render", src: "assets/img/projects/hypersonic-cutting-tool/gallery-34-render-pink.webp", caption: "Colour variant: pink carbon weave", alt: "A render of the tool in black and pink with a carbon-fibre weave pattern, on a dark wooden workbench in warm light, with three spare blades and wood chips around it" },
      { group: "Materials", src: "assets/img/projects/hypersonic-cutting-tool/gallery-35-materials.webp", caption: "Material selection", alt: "A material sheet in Norwegian: red ABS and brushed steel on the blade holder, light brushed steel on the nose ring, green ABS and half-perforated ABS on the body, a sci-fi vinyl decal for the logo, and dark textured ABS on the slider", fit: "contain" },
      { group: "Finished product", src: "assets/img/projects/hypersonic-cutting-tool/gallery-33-finished.webp", caption: "The finished prototype", alt: "A photo of the finished tool on a wooden worktop: glossy green and black shell with silver outlines and red BOSCH lettering, a red blade holder and a fitted blade" },
      { group: "Finished product", video: "assets/video/hypersonic-cutting-tool/cutting-test-sound.mp4", sound: true, caption: "Cutting test (with sound)", poster: "assets/video/hypersonic-cutting-tool/cutting-test-poster.webp", alt: "Clip: the working prototype carving wood, plastic and an aluminium can" },
      { group: "Prototype", src: "assets/img/projects/hypersonic-cutting-tool/gallery-08-teardown.webp", caption: "Teardown. Motor: RS555 brushed DC. Battery: 18650 Li-ion cell. Control board: CYJ2302_V1.02, with the display mounted on it.", alt: "The prototype taken apart: motor and blade-head washers, battery and control board, and the two printed shell halves" },
      { group: "Production", src: "assets/img/projects/hypersonic-cutting-tool/gallery-26-production-grip-prints.webp", caption: "Three 3D-printed body shapes", alt: "Three white 3D-printed models of the tool body side by side on a wooden worktop, each narrowing differently towards the front, with visible print lines", fit: "contain" },
      { group: "Production", src: "assets/img/projects/hypersonic-cutting-tool/gallery-25-production-white-model.webp", caption: "Unpainted model, held in the hand", alt: "A hand holding an unpainted white model of the tool, with a white blade in the tip, over a scratched wooden worktop" },
      { group: "Production", src: "assets/img/projects/hypersonic-cutting-tool/gallery-17-production-shell.webp", caption: "The painted shell before assembly", alt: "The painted shell of the tool on a white surface: glossy green and black with silver outlines and orange-red BOSCH lettering, with empty openings for the display, the button and the screws" },
      { group: "Production", src: "assets/img/projects/hypersonic-cutting-tool/gallery-29-production-back.webp", caption: "The back of the shell", alt: "The back of the painted shell on a white surface: a glossy green panel with a grey section towards the front, on a black body" },
      { group: "Logo design", src: "assets/img/projects/hypersonic-cutting-tool/gallery-28-logo.webp", caption: "The HyperSonic logo", alt: "The HyperSonic logo on white: slanted, angular dark red letters patterned with thin blue and purple rings" },
      { group: "Logo design", src: "assets/img/projects/hypersonic-cutting-tool/gallery-31-logo-green.webp", caption: "On green, with the white edge", alt: "The HyperSonic logo on dark green: slanted, angular dark red letters with a white edge, patterned with thin blue and purple rings" },
      { group: "Packaging design", src: "assets/img/projects/hypersonic-cutting-tool/gallery-12-packaging.webp", caption: "Render: box, insert and manual (concept box art)", alt: "The retail box opened: the tool in a foam insert with blades and a USB-C charger, and the instruction manual" },
      { group: "Packaging design", src: "assets/img/projects/hypersonic-cutting-tool/gallery-15-packaging-insert-render.webp", caption: "Render: the insert, with a covered blade tray and charger", alt: "A close render of the dark foam insert: the green tool in its recess, a tray of blades under a clear cover, and a charger and USB-C plug in their own pocket" },
      { group: "Packaging design", src: "assets/img/projects/hypersonic-cutting-tool/gallery-18-packaging-front-art.webp", caption: "Box front, designed in Photoshop (concept box art)", alt: "The flat artwork for the box front: a white band with the Bosch logo under a multicoloured strip, and a green panel with the tool, an Easy / Medium / Advanced scale, the text Hypersonic Cutter 12V QuickSnap, Cordless Combi Tool, a 10KHZ 12V label, and the charger and blades included", fit: "contain" },
      { group: "Packaging design", src: "assets/img/projects/hypersonic-cutting-tool/gallery-27-packaging-box.webp", caption: "The real box, closed (concept box art)", alt: "A photo of the closed box on a white surface: a green front with the Bosch logo, a picture of the HyperSonic tool, 10KHZ and 12V figures and a Norwegian flag", fit: "contain" },
      { group: "Packaging design", src: "assets/img/projects/hypersonic-cutting-tool/gallery-16-packaging-real.webp", caption: "The real box and insert (concept box art)", alt: "A photo of the physical packaging on a wooden floor: the green and white printed box standing behind a white insert that holds the prototype, a cable and a row of blades", fit: "contain" },
      { group: "Packaging design", src: "assets/img/projects/hypersonic-cutting-tool/gallery-30-manual.webp", caption: "User manual cover (concept)", alt: "The user manual cover: the Bosch logo on white above a green page with the words USER MANUAL, the HyperSonic logo, a picture of the tool and a 12V battery badge", fit: "contain" },
      { group: "CAD", src: "assets/img/projects/hypersonic-cutting-tool/gallery-14-drawing.webp", caption: "Technical drawing", alt: "A3 technical drawing of the body (SolidWorks): front, top and end views, section A-A, hole callouts with counterbores, overall length 185 mm, general tolerances NS-ISO 2768-1m", fit: "contain" },
      { group: "CAD", src: "assets/img/projects/hypersonic-cutting-tool/gallery-13-cad-early-body.webp", caption: "Early body model", alt: "An early SolidWorks model of the closed body: tapered shell, vents, button recess and the threaded blade mount" },
      { group: "CAD", src: "assets/img/projects/hypersonic-cutting-tool/gallery-09-cad-assembly.webp", caption: "Assembly", alt: "SolidWorks assembly with the top shell removed: blade head, vibration pin, motor, battery and control board" },
      { group: "CAD", src: "assets/img/projects/hypersonic-cutting-tool/gallery-11-cad-internals.webp", caption: "Internals", alt: "SolidWorks model of the lower shell with the motor, battery and board in place" },
      { group: "CAD", src: "assets/img/projects/hypersonic-cutting-tool/gallery-10-cad-section.webp", caption: "Shell section", alt: "SolidWorks section of the shell: motor mount, clips, screw bosses and the blade-head housing" },
      { group: "In VR", src: "assets/img/projects/vr-physics-character/gallery-07-product-design-studio.webp", caption: "Hologram in the VR product design studio", alt: "The VR product design studio: a large glowing blue hologram of the cutting tool under the ceiling, a sketch of it on a wall screen, and models of it on a table" },
      { group: "In VR", src: "assets/img/projects/vr-physics-character/gallery-08-product-design-hand.webp", caption: "Holding the tool in VR", alt: "A virtual hand holding a white and green model of the cutting tool with BOSCH and HyperSonic lettering, above a wooden table with other models on it", fit: "contain" },
      { group: "Concept", src: "assets/img/projects/hypersonic-cutting-tool/gallery-03-concept-render.webp", caption: "Concept render", alt: "A concept render of the tool in blue and silver" },
      { group: "Concept", src: "assets/img/projects/hypersonic-cutting-tool/gallery-04-sketches.webp", caption: "Sketches", alt: "Pencil sketches of the tool's shape and the blade head" },
      { group: "Concept", src: "assets/img/projects/hypersonic-cutting-tool/gallery-05-sketchbook.webp", caption: "Sketchbook", alt: "A sketchbook spread of concept drawings for the tool", fit: "contain" },
      { group: "Concept", src: "assets/img/projects/hypersonic-cutting-tool/gallery-06-clay-ergonomics.webp", caption: "Clay grip model", alt: "A hand holding the clay model used to explore the grip" },
      { group: "Concept", src: "assets/img/projects/hypersonic-cutting-tool/gallery-07-3d-model.webp", caption: "Concept drawing", alt: "A concept drawing of the tool in bright green on a dark background, with a hand sketched around it in thin lines to show the grip" }
    ],

    demo: null,
    video: null
  },

  {
    slug: "headlamp-torch",
    title: "Headlamp and Detachable Torch",
    short: "Headlamp & Torch",
    category: "Physical products",
    year: "2024",
    tagline: "Upwork client project that took me 2 weeks.",
    summary: "A client project through Upwork: a headlamp with a detachable torch module, one light that serves two use cases. I developed the mechanical concept and form in CAD, focusing on how the detach mechanism, ergonomics and manufacturability would work in a real product.",

    role: "Freelance product designer (Upwork client)",
    contributions: [
      "The mechanical concept and the detach mechanism",
      "Form and ergonomics in CAD",
      "Designed with manufacturability in mind",
      "Product renders"
    ],
    platform: "Client project (Upwork)",
    teamSize: "Solo",
    length: "About 2 weeks",
    engine: "Fusion 360",
    tools: ["Blender", "DaVinci Resolve"],

    links: [
      { label: "On ArtStation", url: "https://www.artstation.com/artwork/BXQZGl" },
      { label: "Marketing page", url: "headlamp-torch/marketing.html" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/headlamp-torch/hero.webp",
      poster: "assets/img/projects/headlamp-torch/hero.webp",
      alt: "The headlamp on its blue strap, with the torch module clipped in"
    },
    thumb: "assets/img/projects/headlamp-torch/thumb.webp",
    cover: {
      src: "assets/img/projects/headlamp-torch/cover-torch.webp",
      width: 1665, height: 900, ink: "#ffffff",
      alt: "A render of the detached torch on a dark background: a glowing blue lens in a yellow frame, a dial, a button and a yellow ring around the black body",
      title: ["Headlamp", "& Torch"],
      line: "Upwork client project that took me 2 weeks.",
      marks: "headlamp"
    },

    breakdown: [

    ],

    gallery: [
      { group: "Animation", video: "assets/video/headlamp-torch/torch-light.mp4", caption: "The torch turning as its lens lights up", poster: "assets/video/headlamp-torch/torch-light-poster.webp", alt: "Clip: the detached torch turning slowly while its lens goes from dark to blue to bright white", fit: "contain" },
      { group: "Prototype", src: "assets/img/projects/headlamp-torch/gallery-01-headlamp.webp", caption: "Headlamp with torch", alt: "The headlamp on its blue strap, with the torch module clipped in", fit: "contain" },
      { group: "Prototype", src: "assets/img/projects/headlamp-torch/gallery-02-front.webp", caption: "Front", alt: "The headlamp from the front: the blue lens, the button and the strap mount", fit: "contain" },
      { group: "Prototype", src: "assets/img/projects/headlamp-torch/gallery-03-torch.webp", caption: "Detached torch", alt: "The detached torch module held at an angle", fit: "contain" },
      { group: "Prototype", src: "assets/img/projects/headlamp-torch/gallery-04-torch-side.webp", caption: "Torch side", alt: "The torch module from the side", fit: "contain" },
      { group: "Prototype", src: "assets/img/projects/headlamp-torch/gallery-05-torch-close.webp", caption: "Lens and button", alt: "A close-up of the torch's lens and button", fit: "contain" },
      { group: "Prototype", src: "assets/img/projects/headlamp-torch/gallery-06-lens.webp", caption: "Lens and grip", alt: "The lens and the grip texture up close", fit: "contain" },
      { group: "Prototype", src: "assets/img/projects/headlamp-torch/gallery-07-torch-detail.webp", caption: "Yellow accents", alt: "The torch module with its yellow accents", fit: "contain" },
      { group: "Prototype", src: "assets/img/projects/headlamp-torch/gallery-08-mechanism.webp", caption: "Detach mechanism", alt: "The underside of the torch, showing the detach mechanism" },
      { group: "CAD", src: "assets/img/projects/headlamp-torch/gallery-09-cad.webp", caption: "CAD model", alt: "The headlamp and strap modelled in CAD" },
      { group: "Marketing", src: "assets/img/projects/headlamp-torch/gallery-10-marketing-hero.webp", caption: "Landing page: hero", alt: "The top of a product landing page: the headline 'One light. Two ways to carry it.' beside a close-up of the headlamp", fit: "contain" },
      { group: "Marketing", src: "assets/img/projects/headlamp-torch/gallery-11-marketing-how.webp", caption: "Landing page: how it works", alt: "A landing page section titled 'Clip in. Clip out.' with three steps beside the headlamp in its strap mount", fit: "contain" },
      { group: "Marketing", src: "assets/img/projects/headlamp-torch/gallery-12-marketing-details.webp", caption: "Landing page: details", alt: "Four detail cards on a landing page: framed lens, controls under the thumb, yellow accents and textured grip", fit: "contain" }
    ],

    demo: null,
    video: null
  },

  {
    slug: "helix-formula-student",
    title: "Helix Formula Student Bodywork",
    short: "Formula Student",
    category: "Physical products",
    year: "2024",
    tagline: "Bodywork design and construction lead for NMBU’s first Formula Student team.",
    summary: "Helix was NMBU’s first Formula Student team. The role covered the design and construction of the bodywork, the vinyl wrap, and making and applying the required and sponsor stickers, all within the Formula Student rules. The bodywork passed under the safety category, and the car went to the Nordic test event in Sweden and to Formula Student at Silverstone in 2024.",

    role: "Bodywork design and construction lead",
    contributions: [
      "Bodywork design in SolidWorks, Onshape, Procreate and Blender",
      "Bodywork construction, with carbon-fibre panels and a glass-fibre nosecone",
      "Livery design and vinyl wrapping",
      "Making and applying the required and sponsor stickers",
      "Questionnaires on what people wanted to see on the car",
      "The team logo, drawn in Procreate",
      "Led a production team of two"
    ],
    platform: "Formula Student race car",
    teamSize: "TODO",
    length: "TODO",
    engine: "SolidWorks",
    tools: ["Onshape", "Procreate", "Blender", "Substance 3D"],

    links: [
      { label: "Helix Formula Student", url: "https://www.helixnmbu.no" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/helix-formula-student/hero.webp",
      poster: "assets/img/projects/helix-formula-student/hero.webp",
      alt: "The Helix car at Silverstone, with a driver in the cockpit and officials around it"
    },
    thumb: "assets/img/projects/helix-formula-student/thumb.webp",
    cover: {
      src: "assets/img/projects/helix-formula-student/gallery-07-render-front.webp",
      width: 800, height: 457, ink: "#0d0f14",
      alt: "A render of the Helix car from the front corner in its blue and turquoise livery, number 59, on a grey background",
      title: [
        { logo: "assets/img/projects/helix-formula-student/cover-coil.webp", alt: "", width: 360, height: 587, symbol: true, size: 0.9 },
        { logo: "assets/img/projects/helix-formula-student/cover-wordmark.svg", alt: "Helix", width: 1224, height: 306, tint: true },
        "Formula Student"
      ],
      line: "Bodywork, livery and vinyl wrap for NMBU’s first Formula Student car",
      marks: "race-car"
    },

    breakdown: [
      {
        heading: "The bodywork",
        body: [
          "Carbon-fibre panels were fitted between the chassis tubes. The nosecone is glass fibre and deliberately simple: the focus was on production, not aerodynamics."
        ]
      },
      {
        heading: "Working with the team",
        body: [
          "Most of the work was done solo, with a small team of two helping in production. Questionnaires collected what people wanted to see on the car, and there was close contact with the team lead and the rest of the team throughout."
        ]
      },
      {
        heading: "Approved",
        body: [
          "The bodywork falls under the safety category at scrutineering, and it was approved. Thanks to foliekniven.no for sponsoring the vinyl for the car."
        ]
      }
    ],

    gallery: [
      { group: "Build and wrap", video: "assets/video/helix-formula-student/build-and-wrap.mp4", sound: true, caption: "Building, wrapping and racing", poster: "assets/video/helix-formula-student/build-and-wrap-poster.webp", alt: "Clip: making the bodywork, applying the vinyl wrap and sponsor stickers, the finished car, and the team at Silverstone" },
      { group: "Silverstone", src: "assets/img/projects/helix-formula-student/gallery-01-silverstone.webp", caption: "At Silverstone", alt: "The car at Silverstone, a driver in a green suit in the cockpit and officials around it" },
      { group: "Silverstone", src: "assets/img/projects/helix-formula-student/gallery-02-team.webp", caption: "The Helix team", alt: "The Helix team posing with the car" },
      { group: "Silverstone", src: "assets/img/projects/helix-formula-student/gallery-03-in-the-pits.webp", caption: "In the pit lane", alt: "The car in the pit lane at Silverstone", fit: "contain" },
      { group: "Silverstone", src: "assets/img/projects/helix-formula-student/gallery-04-wrapping.webp", caption: "Applying the wrap", alt: "Applying the vinyl wrap to a bodywork panel" },
      { group: "Silverstone", src: "assets/img/projects/helix-formula-student/gallery-05-safety-sticker.webp", caption: "Passed scrutineering", alt: "The scrutineering safety sticker on the blue bodywork", fit: "contain" },
      { group: "Production", src: "assets/img/projects/helix-formula-student/gallery-17-nose-form.webp", caption: "The layered wooden form", alt: "A hollow box form built from stacked layers of wood with a rounded rectangular opening, standing in a workshop with tubes of glue or sealant in front", fit: "contain" },
      { group: "Production", src: "assets/img/projects/helix-formula-student/gallery-18-nose-on-frame.webp", caption: "The nose on the frame, before paint", alt: "The rough, unpainted nose of the car at the front of the black tube frame, brown and beige with rounded edges, with a pale seat shell in the background", fit: "contain" },
      { group: "Render", src: "assets/img/projects/helix-formula-student/gallery-06-render-rear.webp", caption: "Render: rear", alt: "A render of the car in its blue livery from behind" },
      { group: "Render", src: "assets/img/projects/helix-formula-student/gallery-07-render-front.webp", caption: "Render: front corner", alt: "A render of the car from the front corner" },
      { group: "Render", src: "assets/img/projects/helix-formula-student/gallery-08-render-head-on.webp", caption: "Render: head-on", alt: "A render of the car head-on" },
      { group: "Render", src: "assets/img/projects/helix-formula-student/gallery-09-render-side.webp", caption: "Render: side", alt: "A render of the car from the side, number 59" },
      { group: "CAD", src: "assets/img/projects/helix-formula-student/gallery-15-cad-full-car.webp", caption: "CAD: the full car assembly", alt: "A SolidWorks assembly of the whole car: blue bodywork, seat, wheels, suspension and chain drive on a flat base plate", fit: "contain" },
      { group: "CAD", src: "assets/img/projects/helix-formula-student/gallery-16-cad-transparent.webp", caption: "CAD: see-through view of the assembly", alt: "The same SolidWorks assembly shown see-through from the other side, with the frame, seat, drivetrain and suspension visible through the bodywork", fit: "contain" },
      { group: "CAD", src: "assets/img/projects/helix-formula-student/gallery-14-cad-bodywork.webp", caption: "CAD: bodywork panels on the tube frame", alt: "A SolidWorks model of the car: flat blue bodywork panels fitted around the grey tube frame and roll hoops", fit: "contain" },
      { group: "Concept", src: "assets/img/projects/helix-formula-student/gallery-10-sketch-side.webp", caption: "Sketch: turquoise", alt: "A side-view sketch of the car in turquoise", fit: "contain" },
      { group: "Concept", src: "assets/img/projects/helix-formula-student/gallery-11-sketch-blue.webp", caption: "Sketch: blue", alt: "A side-view sketch of the car in blue", fit: "contain" },
      { group: "Concept", src: "assets/img/projects/helix-formula-student/gallery-12-sketch-top.webp", caption: "Sketch: top view", alt: "A top-view sketch of the car's bodywork", fit: "contain" },
      { group: "Concept", src: "assets/img/projects/helix-formula-student/gallery-13-arken-lettering.webp", caption: "“Arken” lettering", alt: "Hand-lettered “Arken” lettering in turquoise" }
    ],

    demo: null,
    video: null
  },

  /* ---------------------------------------------------------------- 07 --- */
  {
    slug: "snostjerne-lamps",
    title: "Snøstjerne Lamps",
    category: "Physical products",
    year: "TODO",
    tagline: "Original lamp designs, 3D-printed in plant-based PLA and PETG and sold through my own web shop.",
    summary:
      "Lamps and interior products designed with a focus on new geometry, function and a Nordic design language. The lamps are made for production in plant-based PLA and PETG, used for both the shades and the bases, and are sold through the Snøstjerne web shop, built on Shopify with Posten/Bring delivery.",

    role: "TODO",
    contributions: [
      "Lamp design and 3D modelling",
      "Production by 3D printing in PLA and PETG",
      "A Shopify web shop with Posten/Bring delivery",
      "Web design and social media"
    ],
    platform: "Physical product",
    teamSize: "TODO",
    length: "TODO",
    engine: "Blender",
    tools: ["Substance 3D", "Shopify"],

    links: [
      { label: "snøstjerne.no", url: "https://www.xn--snstjerne-m8a.no" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/snostjerne-lamps/hero.webp",
      poster: "assets/img/projects/snostjerne-lamps/hero.webp",
      alt: "Three lit lamps side by side: a white twisted lamp, a pink wavy lamp and a white lamp of tall wavy ribs"
    },
    thumb: "assets/img/projects/snostjerne-lamps/thumb.webp",
    cover: {
      src: "assets/img/projects/snostjerne-lamps/cover-lamps.webp",
      width: 1248, height: 675, ink: "#ffffff", beside: true, serif: true, shade: true,
      alt: "Three wavy Snøstjerne lamps in pale yellow, pink and lilac on three-legged bases, on a table in sunlight",
      title: [
        { logo: "assets/img/projects/snostjerne-lamps/cover-star.webp", alt: "", width: 360, height: 531, symbol: true, size: 0.85 },
        { logo: "assets/img/projects/snostjerne-lamps/cover-wordmark.webp", alt: "Snøstjerne", width: 1200, height: 230, tint: true },
        "Lamps"
      ],
      line: "Lamps I design, 3D-print and sell in my own web shop",
      marks: "lamps"
    },

    /* The turntable. Shoot one full turn of the lamp on a turntable, a photo
       every 15 degrees, same exposure and framing, and drop them in as
       01.webp … 24.webp — then set ext to "webp" and delete this note. */
    spin: {
      dir: "assets/img/projects/snostjerne-lamps/spin",
      count: 24,
      ext: "svg",
      heading: "Turn the lamp",
      alt: "A Snøstjerne lamp seen from every angle",
      note: "TODO — replace the 24 placeholder frames with photographs of the real lamp."
    },

    /* The configurator. Every option below is a PLACEHOLDER so the thing can
       be seen working: sizes, shade materials, colours, light temperatures
       and cords are guesses, not the real range. Replace them with what you
       actually make, then set ready: true. To use the real lamp instead of
       the procedural star, export a .glb with the shade and cord as separate
       named meshes and fill in model. */
    configurator: {
      ready: false,
      heading: "Configure a lamp",
      note: "TODO — one line about ordering or the real range, or delete this.",
      model: { src: "TODO — assets/models/snostjerne.glb", parts: { shade: ["Shade*"], cord: ["Cord*"], base: ["Base*"] } },
      options: [
        { id: "mount", label: "Mount", choices: [
          { id: "pendant", label: "Pendant" },
          { id: "table",   label: "Table" }
        ] },
        { id: "size", label: "Size", default: "m", choices: [
          { id: "s", label: "Small",  scale: 0.8 },
          { id: "m", label: "Medium", scale: 1.0 },
          { id: "l", label: "Large",  scale: 1.25 }
        ] },
        { id: "shade", label: "Shade", kind: "material", target: "shade", choices: [
          { id: "paper",   label: "Paper",           material: { roughness: 0.95, sheen: 0.5, glow: 1.0 } },
          { id: "acrylic", label: "Frosted acrylic", material: { roughness: 0.3, transmission: 0.6, thickness: 0.3, glow: 0.85 } },
          { id: "metal",   label: "Brushed metal",   material: { roughness: 0.32, metalness: 1, glow: 0.04 } }
        ] },
        { id: "colour", label: "Colour", kind: "colour", target: "shade", choices: [
          { id: "snow",     label: "Snow white", color: "#f2eee6" },
          { id: "ice",      label: "Ice blue",   color: "#c9dcf0" },
          { id: "red",      label: "Red",        color: "#c2402f" },
          { id: "brass",    label: "Brass",      color: "#b8914f" },
          { id: "graphite", label: "Graphite",   color: "#34373e" }
        ] },
        { id: "light", label: "Light", kind: "light", default: "2700", choices: [
          { id: "2200", label: "2200 K", kelvin: 2200 },
          { id: "2700", label: "2700 K", kelvin: 2700 },
          { id: "3000", label: "3000 K", kelvin: 3000 }
        ] },
        { id: "cord", label: "Cord", kind: "colour", target: "cord", choices: [
          { id: "black", label: "Black", color: "#1b1b1d" },
          { id: "white", label: "White", color: "#ecebe7" },
          { id: "red",   label: "Red textile", color: "#9e2b22" }
        ] }
      ]
    },

    breakdown: [
      {
        heading: "Design",
        body: [
          "Lamps and interior products with a focus on new geometry, function and a kind of Nordic design language. The design process covers concept development, digital modelling and iteration, weighing looks against practical concerns such as light distribution, proportions and materials."
        ]
      },
      {
        heading: "Made for 3D printing",
        body: [
          "The lamps are made for production in plant-based PLA and PETG, used for both the shades and the bases. The materials make complex shapes and precise production possible, and they are a more sustainable alternative to traditional plastics. The designs are made for additive manufacturing, with attention to structure, tolerances and surface quality."
        ]
      },
      {
        heading: "The shop",
        body: [
          "The finished lamps are for sale in the Snøstjerne web shop: a fully working Shopify site with Posten/Bring integration for delivery."
        ]
      }
    ],

    gallery: [
      { group: "Photos", src: "assets/img/projects/snostjerne-lamps/gallery-01-three-lamps.webp", caption: "Three lamps in sunlight", alt: "Three lamps, pale yellow, pink and lilac, on a table in sunlight with plants", fit: "contain" },
      { group: "Photos", src: "assets/img/projects/snostjerne-lamps/gallery-02-pink-lamp.webp", caption: "Pink wave lamp", alt: "A pink wavy lamp on a matching pink three-legged base, against a grey wall", fit: "contain" },
      { group: "Photos", src: "assets/img/projects/snostjerne-lamps/gallery-03-wave-lamp.webp", caption: "Wave lamp", alt: "A white lamp of tall wavy ribs, lit, on a black three-legged base", fit: "contain" },
      { group: "Photos", src: "assets/img/projects/snostjerne-lamps/gallery-04-tiered-lamp.webp", caption: "Tiered lamp", alt: "A white tiered lamp with a fine textured surface, lit, on a black three-legged base", fit: "contain" },
      { group: "Photos", src: "assets/img/projects/snostjerne-lamps/gallery-05-twist-lamp.webp", caption: "Twist lamp", alt: "A white rounded lamp with twisting ribs, lit, on a black three-legged base", fit: "contain" },
      { group: "Photos", src: "assets/img/projects/snostjerne-lamps/gallery-06-marbled-lamp.webp", caption: "Marbled lamp", alt: "A twisted lamp in speckled cream and brown, lit from inside", fit: "contain" },
      { group: "Photos", src: "assets/img/projects/snostjerne-lamps/gallery-07-amber-lamp.webp", caption: "Amber lamp", alt: "A small amber wavy lamp glowing on a table next to a glass Christmas tree", fit: "contain" },
      { group: "Photos", src: "assets/img/projects/snostjerne-lamps/gallery-08-keyring-lamp.webp", caption: "Keyring lamp", alt: "A tiny wavy lamp on a keyring, glowing blue", fit: "contain" },
      { group: "Web shop", src: "assets/img/projects/snostjerne-lamps/gallery-14-shop-front-page.webp", caption: "Web shop: front page", alt: "The Snøstjerne web shop front page: a pink wavy lamp on a tripod base under the heading “Norsk design” and a “Kjøp” (buy) button", fit: "contain" },
      { group: "Web shop", src: "assets/img/projects/snostjerne-lamps/gallery-15-shop-range.webp", caption: "Web shop: the range. Snøstjerne Lampe, Virvel, Vev, Bølger and Snølykt", alt: "The web shop product grid with five lamps and their prices, from 450 to 700 kr, and colour options", fit: "contain" },
      { group: "Render", src: "assets/img/projects/snostjerne-lamps/gallery-09-render-wave.webp", caption: "Render: wave shade", alt: "A render of a wavy lamp shade on a grid floor" },
      { group: "Render", src: "assets/img/projects/snostjerne-lamps/gallery-10-render-twist.webp", caption: "Render: twist shade", alt: "A render of a twisted lamp shade in lilac and cream, with its base below" },
      { group: "Render", src: "assets/img/projects/snostjerne-lamps/gallery-11-render-base.webp", caption: "Render: base", alt: "A render of the three-legged lamp base" },
      { group: "Render", src: "assets/img/projects/snostjerne-lamps/gallery-17-early-render.webp", caption: "Early render: the lamp on a living-room table", alt: "An early render of a glowing pink wavy lamp on a fluted base, on a wooden coffee table in a living room" },
      { group: "Process", src: "assets/img/projects/snostjerne-lamps/gallery-20-concept-drawing.webp", caption: "Concept drawing: shade, base versions and exploded view", alt: "A marker and pencil concept sheet for the lamp: a blue wavy shade cut away to show a glowing yellow bulb on a socket inside the base, a star-shaped top view made from a repeated segment, an exploded view of shade, socket cover and round base with the cable, a three-legged version of the base, and two other shade ideas, one twisted and one with thicker parts", fit: "contain" },
      { group: "Process", src: "assets/img/projects/snostjerne-lamps/gallery-12-blender-modelling.webp", caption: "Modelling in Blender", alt: "Modelling the lamp shades in Blender" },
      { group: "Process", src: "assets/img/projects/snostjerne-lamps/gallery-16-3d-view.webp", caption: "3D view: shade and base from below", alt: "A 3D view from below of the purple wavy shade and the pink fluted base, showing the round socket opening and the cable channel in the bottom of the base", fit: "contain" },
      { group: "Process", src: "assets/img/projects/snostjerne-lamps/gallery-13-slicer.webp", caption: "Prepared for printing", alt: "A lamp shade prepared for 3D printing in the slicer" },
      { group: "Process", src: "assets/img/projects/snostjerne-lamps/gallery-19-slicer-vase-mode.webp", caption: "Sliced for a Bambu Lab P2S: vase-mode profile, 0.24 mm layers, about 4 hours and 93 g of filament", alt: "Bambu Studio showing the wavy shade sliced in vase mode on a Bambu Lab P2S with a 0.4 mm nozzle and 0.24 mm layer height; the slicing result reads 31.65 m and 92.86 g of filament and a total time of 4 h 5 min", fit: "contain" },
    ],

    demo: null,
    video: null
  },

  {
    slug: "electric-skateboard",
    title: "Electric Skateboard",
    short: "E-skateboard",
    category: "Physical products",
    year: "TODO",
    tagline: "A surf-style electric skateboard with its own 3D-printed electronics box, later turned into a tiny car called the Gnome.",
    summary: "A surf-style electric skateboard built from 3D-printed and off-the-shelf parts. It is waterproof, has a Bluetooth controller and three speed modes, including a street-legal mode under 300 W. It was later converted into a very small car, the Gnome.",

    role: "TODO",
    contributions: [
      "CAD design of the electronics box and the printed parts",
      "Soldering the electronics",
      "VESC programming of the motor controller",
      "Product testing, including riding in the rain"
    ],
    platform: "Physical product",
    teamSize: "TODO",
    length: "TODO",
    engine: "Blender",
    tools: ["VESC Tool"],

    metrics: [
      { label: "Speed modes", value: "3" },
      { label: "Street-legal mode", value: "Under 300 W" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/electric-skateboard/hero-wide.webp",
      poster: "assets/img/projects/electric-skateboard/hero-wide.webp",
      aspect: "2400 / 1096",   /* wider than the standard 16:9, so the whole board fits */
      alt: "The surf-style electric skateboard on a stone ledge, with its electronics box underneath"
    },
    thumb: "assets/img/projects/electric-skateboard/thumb-wide.webp",
    cover: {
      src: "assets/img/projects/electric-skateboard/cover-skis.webp",
      width: 1680, height: 909, ink: "#14151a",
      alt: "The electric skateboard cut out on a pale grey background, with a red and a dark blue 3D-printed snow ski fitted around its front wheels",
      title: ["Electric", "Skateboard"],
      line: "A surf-style board with its own 3D-printed electronics box, and skis for the snow",
      marks: "skateboard"
    },

    breakdown: [
      {
        heading: "The electronics box",
        body: [
          "The board was 3D-scanned so the box that holds the ESC, antenna and battery could follow its shape and curve. The battery is swappable, held to the box with Velcro and a mechanical mount. The rear-wheel motors come from a skateboard manufacturer."
        ]
      },
      {
        heading: "Snow skis",
        body: [
          "The “snow skis” at the front are shaped to fit the wheels so they can be put on and taken off. They are printed in PLA with TPU on the inside so they grip the wheels."
        ]
      }
    ],

    gallery: [
      { group: "Prototype", src: "assets/img/projects/electric-skateboard/gallery-01-board-sharp.webp", caption: "The board", alt: "The surf-style electric skateboard on a stone ledge", fit: "contain" },
      { group: "Prototype", video: "assets/video/electric-skateboard/riding-rain.mp4", caption: "Riding in the rain", poster: "assets/video/electric-skateboard/riding-rain-poster.webp", alt: "Clip: a rider in a blue jacket and white cap rolls past the camera on the electric skateboard, then away down a wet road between houses", fit: "contain" },
      { group: "Gnome conversion", src: "assets/img/projects/electric-skateboard/gallery-06-gnome-dusk-sharp.webp", caption: "Gnome conversion at dusk", alt: "The Gnome conversion at dusk: the board with a seat and a light", fit: "contain" },
      { group: "Gnome conversion", src: "assets/img/projects/electric-skateboard/gallery-07-gnome-seat-sharp.webp", caption: "Gnome conversion seat", alt: "The Gnome conversion with its seat, on gravel", fit: "contain" },
      { group: "Gnome conversion", src: "assets/img/projects/electric-skateboard/gallery-08-gnome-riding-sharp.webp", caption: "Riding the Gnome", alt: "Riding the Gnome conversion, seated", fit: "contain" },
      { group: "Steering wheel", src: "assets/img/projects/electric-skateboard/gallery-10-wheel-cad-front.webp", caption: "CAD: the remote holder", alt: "A SolidWorks model of a grey steering wheel with a bright green holder on the right-hand side, and a photo of the remote controller placed behind the holder as a reference" },
      { group: "Steering wheel", src: "assets/img/projects/electric-skateboard/gallery-11-wheel-cad-back.webp", caption: "CAD: the back", alt: "The steering wheel model from behind: a round hub with a small hole in its side, a grip on the right, and the remote controller reference photo on the left" },
      { group: "Snow skis", src: "assets/img/projects/electric-skateboard/gallery-12-snow-skis.webp", caption: "Snow skis on the front wheels", alt: "The skateboard on a wooden floor with a red and a dark blue 3D-printed ski fitted around the front wheels", fit: "contain" },
      { group: "Snow skis", src: "assets/img/projects/electric-skateboard/gallery-14-snow-skis-under.webp", caption: "The underside with both skis on", alt: "The underside of the skateboard seen from above: rear wheels on the left, the black electronics box in the middle, and the red and dark blue skis on the front wheels", fit: "contain" },
      { group: "Electronics box", src: "assets/img/projects/electric-skateboard/gallery-04-electronics-box-sharp.webp", caption: "Electronics box", alt: "The printed electronics box mounted under the board" },
      { group: "Electronics box", src: "assets/img/projects/electric-skateboard/gallery-09-battery.webp", caption: "The battery in the open hatch", alt: "The electronics box under the board with its hatch open, seen from above: a 36 V lithium-ion battery pack with a red and black cable and two yellow connectors, beside the truck and wheels" },
      { group: "Electronics box", src: "assets/img/projects/electric-skateboard/gallery-04b-box-render.webp", caption: "Box render", alt: "A render of the electronics box in dark grey on a pale studio backdrop, showing the hinged hatch with its two metal latches, the side port and the mounting lugs" },
      { group: "Electronics box", src: "assets/img/projects/electric-skateboard/gallery-05-box-model.webp", caption: "Box 3D model", alt: "The electronics box modelled in Blender: a two-part shell on a curved base plate, with a hinged hatch held by two latches, a round port and a screen cutout on the side, and mounting lugs along the edge" },
      { group: "Electronics box", src: "assets/img/projects/electric-skateboard/gallery-05b-box-underside.webp", caption: "Box 3D model: underside", alt: "The electronics box model seen from below: the curved base plate that sits against the deck, with screw holes around the edge and the latches on one side" },
      { group: "Electronics box", src: "assets/img/projects/electric-skateboard/gallery-05c-box-cad.webp", caption: "Box CAD model in SolidWorks", alt: "The electronics box rebuilt as a CAD model in SolidWorks, in plain grey: the hatch with two hook latches on the near side, a round port and a screen cutout, mounting lugs with screw holes, and the curved base plate" },
      { group: "Electronics box", src: "assets/img/projects/electric-skateboard/gallery-05d-box-cad-wireframe.webp", caption: "Box CAD model: see-through view", alt: "The same SolidWorks model drawn as see-through outlines, showing the inside of the shell, the hinge knuckles along the far edge of the hatch, the latch levers and their pins, and the screw holes through the base plate" },
      { group: "Concept", src: "assets/img/projects/electric-skateboard/gallery-02-sketchbook-sharp.webp", caption: "Sketchbook plan", alt: "A sketchbook spread planning the board and its electronics box" },
    ],

    demo: null,
    video: null
  },

  {
    slug: "modular-desk-warehouse",
    title: "Modular Desk Warehouse",
    short: "Desk Warehouse",
    category: "Physical products",
    year: "TODO",
    tagline: "A stackable, 3D-printed shelf system for the desk, in the style of warehouse racking.",
    summary: "Messy desk? Like warehouses? This is a customisable shelf system for the desktop, made by modifying an existing 3D-printed shelf system with new parts and the option to extend it in height. The parts print flat without supports and fit together into longer and taller units.",

    role: "TODO",
    contributions: [
      "Modified an existing 3D-printed shelf system with new parts",
      "Added the option to extend the system in height",
      "Parts that print flat without supports"
    ],
    platform: "Physical product",
    teamSize: "TODO",
    length: "TODO",
    engine: "Blender",
    tools: [],

    hero: {
      type: "image",
      src: "assets/img/projects/modular-desk-warehouse/hero-wide.webp",
      poster: "assets/img/projects/modular-desk-warehouse/hero-wide.webp",
      alt: "Orange and black 3D-printed shelf units on a desk, holding pens, a box and tins"
    },
    thumb: "assets/img/projects/modular-desk-warehouse/thumb-wide.webp",
    cover: {
      src: "assets/img/projects/modular-desk-warehouse/cover-racks.webp",
      width: 1740, height: 940, ground: "#1e1e1e", ink: "#ffffff",
      alt: "A render of two small warehouse racks joined side by side on a black background, with orange-red slatted shelves and beams and black uprights",
      title: ["Modular", "Desk", "Warehouse"],
      line: "3D-printed warehouse racking for a messy desk, made to stack and extend",
      marks: "racks"
    },

    breakdown: [
      {
        heading: "Printing and assembly",
        body: [
          "Every part prints flat without supports. The shelves, beams and frames fit together, so units can be joined into longer and taller racks."
        ]
      }
    ],

    gallery: [
      { group: "Prototype", src: "assets/img/projects/modular-desk-warehouse/gallery-01-on-the-desk-sharp.webp", caption: "On the desk", alt: "The orange and black shelf units on a desk, holding pens, a box and tins" },
      { group: "Prototype", src: "assets/img/projects/modular-desk-warehouse/gallery-02-desk-tools.webp", caption: "Holding tools", alt: "The shelves holding tools, a candle and a gyro ball" },
      { group: "Prototype", src: "assets/img/projects/modular-desk-warehouse/gallery-03-tall-stack.webp", caption: "Tall stack", alt: "A tall stacked unit holding notes and a candle", fit: "contain" },
      { group: "Render", src: "assets/img/projects/modular-desk-warehouse/gallery-04-render.webp", caption: "Render", alt: "A render of two shelf units in orange and black" },
      { group: "Render", src: "assets/img/projects/modular-desk-warehouse/gallery-05-parts-flat.webp", caption: "The parts", alt: "The flat parts of the system laid out: shelves, beams and frames" },
      { group: "Render", src: "assets/img/projects/modular-desk-warehouse/gallery-06-parts-angle.webp", caption: "The parts, angled", alt: "The flat parts seen from an angle" },
      { group: "Printing", src: "assets/img/projects/modular-desk-warehouse/gallery-07-slicer.webp", caption: "Printing without supports", alt: "The parts laid flat in the slicer, ready to print without supports" }
    ],

    demo: null,
    video: null
  },

  {
    slug: "shaver-stand",
    title: "Shaver Stand",
    category: "Physical products",
    year: "TODO",
    tagline: "A 3D-printed stand for a Philips OneBlade, a shaver and two razors, with room to plug in two chargers.",
    summary: "A 3D-printed holder for one Philips OneBlade, one shaver and two razors. It is designed to print without supports and to let two chargers plug in while the tools stand in it, and it has its own configurator built in Unreal Engine.",

    role: "TODO",
    contributions: [
      "Concept sketches and design drawings",
      "CAD design of the stand",
      "Designed to print without supports",
      "A configurator in Unreal Engine"
    ],
    platform: "Physical product",
    teamSize: "TODO",
    length: "TODO",
    engine: "Blender",
    tools: ["SolidWorks", "Unreal Engine", "Substance 3D"],

    links: [
      { label: "On ArtStation", url: "https://www.artstation.com/artwork/8wKlyw" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/shaver-stand/hero.webp",
      poster: "assets/img/projects/shaver-stand/hero.webp",
      alt: "A render of the white shaver stand against a purple background: a tall slotted holder for the shaver, a cone-shaped cup, a small cup and a tray on a rounded base"
    },
    thumb: "assets/img/projects/shaver-stand/thumb.webp",
    cover: {
      src: "assets/img/projects/shaver-stand/cover-green.webp",
      width: 1650, height: 892, ink: "#14151a",
      alt: "A render of the shaver stand in mint green on a pink background: a tall split holder, a large cone-shaped cup, a small cup and a tray on a rounded base",
      title: ["Shaver", "Stand"],
      line: "A 3D-printed home for a OneBlade, a shaver and two razors",
      marks: "shaver-stand"
    },

    breakdown: [
      {
        heading: "Design",
        body: [
          "The stand holds one Philips OneBlade, one shaver and two razors, with room for two chargers to plug in while the tools are in place. It prints without supports."
        ]
      },
      {
        heading: "Slicing for print",
        body: [
          "The stand is sliced standing on its base on a textured PEI plate, with no supports. It uses variable layer height: the first layer is 0.20 mm, most of the base and trays are sliced at about 0.08 mm, and the layers get thicker, up to roughly 0.26 mm, through the lower part of the cups and the upper part of the tall holder. The stand is 109.6 mm tall and comes out at 796 layers.",

          "Most of the print runs at roughly 170–200 mm/s. The speed drops well below that along the curved cut edges of the cups and through the upper walls of the tall holder."
        ]
      }
    ],

    gallery: [
      { group: "CAD", src: "assets/img/projects/shaver-stand/gallery-12-cad.webp", caption: "The CAD model in SolidWorks", alt: "The shaver stand modelled in SolidWorks, shown in grey with the feature tree beside it listing the holders, cutouts, keyholes and cable channel", fit: "contain" },
      { group: "Slicing", src: "assets/img/projects/shaver-stand/gallery-14-slicer-layers.webp", caption: "Sliced with variable layer height", alt: "The sliced stand on the print bed, coloured by layer height: magenta, about 0.08 mm, over the base, trays and cup rims, and yellow, up to roughly 0.26 mm, on the lower part of the cups and the upper part of the tall holder", fit: "contain" },
      { group: "Slicing", src: "assets/img/projects/shaver-stand/gallery-13-slicer-speed.webp", caption: "Print speed", alt: "The sliced stand coloured by print speed: mostly yellow-green, roughly 170–200 mm/s, with slower pink and magenta areas on the upper walls of the tall holder and along the curved edges of the cups", fit: "contain" },
      { group: "Render", src: "assets/img/projects/shaver-stand/gallery-15-render-in-use.webp", caption: "Render: in use", alt: "A render of the white stand on a marble block, holding a OneBlade, a razor, a safety razor, two toothbrushes in a frosted cup and cotton buds in the tray", fit: "contain" },
      { group: "Render", src: "assets/img/projects/shaver-stand/gallery-00b-wireframe.webp", caption: "Wireframe", alt: "A wireframe view of the shaver stand mesh from the same three-quarter angle, showing the dense quad topology of the holder, cups and base" },
      { group: "Render", video: "assets/video/shaver-stand/turntable.mp4", caption: "Turntable", poster: "assets/video/shaver-stand/turntable-poster.webp", alt: "Clip: the stand rendered in pink with mint cups, turning on a brown backdrop" },
      { group: "Render", src: "assets/img/projects/shaver-stand/gallery-02-render-colours.webp", caption: "Colour options", alt: "Renders of the stand in four colours" },
      { group: "Configurator", video: "assets/video/shaver-stand/configurator.mp4", caption: "Unreal Engine configurator", poster: "assets/video/shaver-stand/configurator-poster.webp", alt: "Clip: the stand in a bathroom scene in Unreal Engine, switching between colours and between the OneBlade and shaver add-ons from an on-screen menu" },
      { group: "Final print", src: "assets/img/projects/shaver-stand/gallery-16-print-empty.webp", caption: "The stand, empty", alt: "The empty cream-white printed stand on a wooden worktop: a large cup, a tall split holder with small rounded square holes, a smaller cup, a side tray and a cable slot in the base" },
      { group: "Final print", src: "assets/img/projects/shaver-stand/gallery-17-print-loaded.webp", caption: "Close-up with the shavers in place", alt: "A close view of the printed stand holding a dark shaver, a black and lime-green OneBlade, a chrome razor and a trimmer comb in the tray", fit: "contain" },
      { group: "Final print", src: "assets/img/projects/shaver-stand/gallery-03-with-shavers.webp", caption: "Holding the shavers", alt: "The printed stand holding a Philips OneBlade, a shaver and razors", fit: "contain" },
      { group: "Final print", src: "assets/img/projects/shaver-stand/gallery-04-front.webp", caption: "Front", alt: "The stand with a shaver and razors, from the front", fit: "contain" },
      { group: "Final print", src: "assets/img/projects/shaver-stand/gallery-05-side.webp", caption: "Side", alt: "The stand from the side", fit: "contain" },
      { group: "Final print", src: "assets/img/projects/shaver-stand/gallery-06-in-use.webp", caption: "In use", alt: "Lifting the OneBlade out of the stand" },
      { group: "Final print", src: "assets/img/projects/shaver-stand/gallery-11-bathroom.webp", caption: "In the bathroom", alt: "The stand on the bathroom shelf beside the sink" },
      { group: "Prototyping", src: "assets/img/projects/shaver-stand/gallery-10-print-iterations.webp", caption: "Three iterations", alt: "Three printed iterations of the stand" },
      { group: "Prototyping", src: "assets/img/projects/shaver-stand/gallery-07-top-view.webp", caption: "Early print with the cable routed in", alt: "The empty printed stand from above, with the cable coming in" },
      { group: "Concept", src: "assets/img/projects/shaver-stand/gallery-09-sketches.webp", caption: "Sketches", alt: "Concept sketches of the stand next to coloured design drawings" }
    ],

    demo: null,
    video: null
  },

  {
    slug: "showreel",
    title: "Showreel",
    category: "Technical art",
    year: "TODO",
    tagline: "A reel of my real-time work, all built in Unreal Engine.",
    summary: "Clips from my Unreal Engine projects, including the Nexo vehicle customizer and VTOL flight, the F-16 flight simulator, environments and game levels.",

    role: "TODO",
    contributions: [],
    platform: "Video",
    teamSize: "TODO",
    length: "TODO",
    engine: "Unreal Engine",
    tools: [],

    links: [],

    hero: {
      type: "video",
      sound: true,
      src: "assets/video/showreel/showreel.mp4",
      poster: "assets/img/projects/showreel/hero.webp",
      alt: "Showreel: real-time projects built in Unreal Engine"
    },
    thumb: "assets/img/projects/showreel/thumb.webp",

    breakdown: [],

    gallery: [],

    demo: null,
    video: null
  },
  {
    slug: "living-rocks",
    title: "The Living Rocks",
    category: "Technical art",
    year: "2026",
    tagline: "Rigged rock creatures with their own movement system, made in Blender, Substance Painter and Unreal Engine.",
    summary: "Rock creatures with moss, lichen and glowing eyes, rigged in Blender, textured in Substance Painter and brought to life in Unreal Engine with their own movement system.",

    role: "TODO",
    contributions: [
      "Modelling and rigging in Blender",
      "A smart lichen material in Substance Painter",
      "A Blueprint movement system in Unreal Engine",
      "Procedural rock and glowing-eye materials in Unreal"
    ],
    platform: "Real-time character",
    teamSize: "TODO",
    length: "TODO",
    engine: "Unreal Engine",
    tools: ["Blender", "Substance 3D Painter", "Blueprints"],

    links: [
      { label: "On ArtStation", url: "https://www.artstation.com/artwork/Jweb4n" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/living-rocks/hero.webp",
      poster: "assets/img/projects/living-rocks/hero.webp",
      alt: "A rock creature with moss on its head and big blue eyes, standing on a forest path"
    },
    thumb: "assets/img/projects/living-rocks/thumb.webp",

    breakdown: [
      {
        heading: "Materials",
        body: [
          "The base material comes from Substance Painter, where a smart lichen material does the moss and lichen. In Unreal, a procedural rock material, with instances such as the one on the left rock in the first picture, and a separate glowing-eyes material finish the look."
        ]
      },
      {
        heading: "Movement",
        body: [
          "The creatures move with a movement system built in Blueprints in Unreal Engine, with a debug view to check it as they walk."
        ]
      }
    ],

    gallery: [
      { group: "Creatures", src: "assets/img/projects/living-rocks/gallery-01-rock-creature.webp", caption: "Rock creature", alt: "A rock creature with moss on its head and big blue eyes, standing on a forest path" },
      { group: "Creatures", video: "assets/video/living-rocks/creatures.mp4", caption: "Walking around", poster: "assets/video/living-rocks/creatures-poster.webp", alt: "Clip: the rock creature walking and looking around on a forest path" },
      { group: "Creatures", src: "assets/img/projects/living-rocks/gallery-02-pair.webp", caption: "Eye colour variants", alt: "Two rock creatures side by side, one with green and one with blue eyes", fit: "contain" },
      { group: "Creatures", src: "assets/img/projects/living-rocks/gallery-03-green-eyes.webp", caption: "Green eyes", alt: "A rock creature with glowing green eyes in dappled forest light" },
      { group: "Creatures", src: "assets/img/projects/living-rocks/gallery-04-two-creatures.webp", caption: "Small and large", alt: "A small and a large rock creature in a forest with purple trees" },
      { group: "Creatures", src: "assets/img/projects/living-rocks/gallery-05-red-eyes.webp", caption: "Red eyes", alt: "A rock creature with red eyes, and a blue one behind it" },
      { group: "Rig and movement", video: "assets/video/living-rocks/rigging.mp4", caption: "Rig in motion", poster: "assets/video/living-rocks/rigging-poster.webp", alt: "Clip: the rig moving in Blender" },
      { group: "Rig and movement", src: "assets/img/projects/living-rocks/gallery-14-rig-weights.webp", caption: "Rig and weight painting", alt: "The creature's armature in Blender, a central body bone with smaller bones for the moss and the horns, one horn showing its weight paint" },
      { group: "Rig and movement", src: "assets/img/projects/living-rocks/gallery-06-movement-debug.webp", caption: "Movement debug", alt: "Movement debug: a small rock creature walking along a forest path" },
      { group: "Rig and movement", src: "assets/img/projects/living-rocks/gallery-10-movement-blueprint.webp", caption: "Movement Blueprint", alt: "The Blueprint for the movement system in Unreal", fit: "contain" },
      { group: "Materials", video: "assets/video/living-rocks/lichen-material.mp4", caption: "Smart lichen material", poster: "assets/video/living-rocks/lichen-material-poster.webp", alt: "Clip: painting the smart lichen material in Substance Painter" },
      { group: "Materials", video: "assets/video/living-rocks/edges.mp4", caption: "Edge wear", poster: "assets/video/living-rocks/edges-poster.webp", alt: "Clip titled “Edges”: the textured creature in Substance Painter" },
      { group: "Materials", src: "assets/img/projects/living-rocks/gallery-09-wireframe.webp", caption: "Wireframe", alt: "The creature's mesh in wireframe" },
      { group: "Materials", src: "assets/img/projects/living-rocks/gallery-11-eyes-material.webp", caption: "Glowing eyes material", alt: "The glowing eyes material in Unreal", fit: "contain" },
      { group: "Materials", src: "assets/img/projects/living-rocks/gallery-12-rock-material.webp", caption: "Procedural rock material", alt: "The procedural rock material in Unreal", fit: "contain" },
      { group: "Materials", src: "assets/img/projects/living-rocks/gallery-13-rock-instance.webp", caption: "Rock material instance", alt: "An instance of the procedural rock material with its parameters", fit: "contain" }
    ],

    demo: null,
    video: null
  },

  {
    slug: "oasis-temple",
    title: "Oasis Temple",
    category: "Technical art",
    year: "2023",
    tagline: "An Unreal Engine 5 environment: a temple cut into desert cliffs beside an oasis.",
    summary: "An Unreal Engine 5.0 environment project, mixing my own models with Megascans, shown in real-time screenshots and through a custom render pipeline for video. The Arches of the Oasis piece grew out of it, more of an artwork made in Blender and Unreal Engine 5. (Oh to live in a temple by an oasis, just fish, sunbathe and hope it’s not all just a mirage.)",

    role: "TODO",
    contributions: [
      "Environment design and lighting in Unreal Engine 5",
      "Own models, mixed with Megascans",
      "A custom render pipeline for the video",
      "The Arches of the Oasis artwork"
    ],
    platform: "Real-time environment",
    teamSize: "TODO",
    length: "TODO",
    engine: "Unreal Engine",
    tools: ["Blender", "Quixel Mixer"],

    links: [
      { label: "Oasis Temple on ArtStation", url: "https://www.artstation.com/artwork/8bE5Qm" },
      { label: "Arches of the Oasis on ArtStation", url: "https://www.artstation.com/artwork/w0Kv8Y" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/oasis-temple/hero.webp",
      poster: "assets/img/projects/oasis-temple/hero.webp",
      alt: "The temple carved into red desert cliffs at night, a purple light pouring from its door under the northern lights"
    },
    thumb: "assets/img/projects/oasis-temple/thumb.webp",

    breakdown: [

    ],

    gallery: [
      { group: "Temple", video: "assets/video/oasis-temple/night-water.mp4", caption: "Across the water at night", poster: "assets/video/oasis-temple/night-water-poster.webp", alt: "Clip: a slow shot across the oasis water at night towards the lit temple, the northern lights above", fit: "contain" },
      { group: "Temple", src: "assets/img/projects/oasis-temple/gallery-01-aurora-temple.webp", caption: "Temple under the northern lights", alt: "The temple carved into red desert cliffs at night, a purple light pouring from its door under green and pink northern lights" },
      { group: "Temple", src: "assets/img/projects/oasis-temple/gallery-02-night-entrance.webp", caption: "Entrance at night", alt: "The temple entrance at night, columns lit purple, a path leading in past palms and flowers" },
      { group: "Temple", src: "assets/img/projects/oasis-temple/gallery-03-sandstorm.webp", caption: "Sandstorm", alt: "The temple in a hazy orange sandstorm, light rays falling over the oasis" },
      { group: "Temple", src: "assets/img/projects/oasis-temple/gallery-04-daylight.webp", caption: "Daylight", alt: "The temple by the oasis in daylight, with dunes and a blue sky" },
      { group: "Temple", src: "assets/img/projects/oasis-temple/gallery-05-light-beam.webp", caption: "Light beam", alt: "A green beam of light rising from the desert at night under a crescent moon" },
      { group: "Arches", src: "assets/img/projects/oasis-temple/gallery-06-arches-aurora.webp", caption: "Arches: northern lights", alt: "Tall stone arches over the water, northern lights and a crescent moon behind them", fit: "contain" },
      { group: "Arches", src: "assets/img/projects/oasis-temple/gallery-07-arches-night.webp", caption: "Arches: night path", alt: "The arches at the end of a stepping-stone path across the water at night" },
      { group: "Arches", src: "assets/img/projects/oasis-temple/gallery-08-arches-day.webp", caption: "Arches: day", alt: "The arches over turquoise water and sand dunes in daylight" },
      { group: "Arches", src: "assets/img/projects/oasis-temple/gallery-09-arches-clouds.webp", caption: "Arches: storm clouds", alt: "The arches under a dark, cloudy sky with a crescent moon" },
      { group: "Arches", src: "assets/img/projects/oasis-temple/gallery-10-arches-beams.webp", caption: "Arches: light beams", alt: "The arches with green and violet light beams under the northern lights" },
      { group: "Arches", src: "assets/img/projects/oasis-temple/gallery-11-arches-portrait.webp", caption: "Arches: portrait", alt: "A tall view of the arches and the path across the water under the northern lights", fit: "contain" },
      { group: "Arches", src: "assets/img/projects/oasis-temple/gallery-12-arches-sun.webp", caption: "Arches: hazy sun", alt: "The arches against a bright, hazy sun, the path leading towards them", fit: "contain" }
    ],

    demo: null,
    video: null
  },

  {
    slug: "arctic-troll-base",
    title: "Arctic Troll Base",
    category: "Technical art",
    year: "2023",
    tagline: "An Unreal Engine environment: a research base in the arctic snow, with a troll behind it.",
    summary: "An Unreal Engine environment: a domed arctic base half buried in snow, with a giant troll towering behind it, shown by day, in a blizzard and at night under the northern lights. The base was modelled in Blender.",

    role: "TODO",
    contributions: [
      "Environment and lighting in Unreal Engine",
      "The base modelled in Blender"
    ],
    platform: "Real-time environment",
    teamSize: "TODO",
    length: "TODO",
    engine: "Unreal Engine",
    tools: ["Blender"],

    links: [
      { label: "On ArtStation", url: "https://www.artstation.com/artwork/1xYPkG" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/arctic-troll-base/hero.webp",
      poster: "assets/img/projects/arctic-troll-base/hero.webp",
      alt: "A domed arctic base in deep snow with a giant troll standing behind it"
    },
    thumb: "assets/img/projects/arctic-troll-base/thumb.webp",

    breakdown: [

    ],

    gallery: [
      { group: "Scene", video: "assets/video/arctic-troll-base/night.mp4", caption: "Night and laser", poster: "assets/video/arctic-troll-base/night-poster.webp", alt: "Clip: the base at night under the northern lights, a red laser beam sweeping the sky" },
      { group: "Scene", src: "assets/img/projects/arctic-troll-base/gallery-01-troll-and-base.webp", caption: "The troll and the base", alt: "A domed arctic base in deep snow, a giant troll standing behind it below a snowy mountain" },
      { group: "Scene", src: "assets/img/projects/arctic-troll-base/gallery-02-base-close.webp", caption: "The base up close", alt: "The domed base up close, with wind turbines, antennas and a fence in the snow, the troll behind" },
      { group: "Scene", src: "assets/img/projects/arctic-troll-base/gallery-03-blizzard.webp", caption: "Blizzard", alt: "The base in a pale blue blizzard, the troll a shadow in the haze behind it" },
      { group: "Scene", src: "assets/img/projects/arctic-troll-base/gallery-04-square-view.webp", caption: "Front view", alt: "The base and the troll from the front, footprints in the snow", fit: "contain" },
      { group: "Scene", src: "assets/img/projects/arctic-troll-base/gallery-05-night-aurora.webp", caption: "Northern lights", alt: "The base at night under the northern lights, a red laser beam shooting into the sky" },
      { group: "Modelling", src: "assets/img/projects/arctic-troll-base/gallery-06-blender-model.webp", caption: "Modelling in Blender", alt: "The base being modelled in Blender" }
    ],

    demo: null,
    video: null
  },

  {
    slug: "nordic-foliage",
    title: "Stylized Nordic Foliage",
    short: "Nordic Foliage",
    category: "Technical art",
    year: "2025–2026",
    tagline: "Stylized Norwegian spruces, flowers and grass, modelled in Blender with textures drawn in Procreate.",
    summary: "Stylized foliage inspired by the Norwegian spruces around me. The spruces, flowers and grass were modelled in Blender with textures drawn by hand in Procreate, and the scene and materials were built in Unreal Engine. All the foliage, terrain and rocks, both models and materials, are my own.",

    role: "TODO",
    contributions: [
      "Spruces, flowers and grass modelled in Blender",
      "Textures drawn by hand in Procreate",
      "Scene and materials in Unreal Engine, including a moving material for the plants",
      "All foliage, terrain and rocks, both models and materials"
    ],
    platform: "Real-time environment",
    teamSize: "TODO",
    length: "TODO",
    engine: "Unreal Engine",
    tools: ["Blender", "Procreate"],

    links: [
      { label: "Spruces on ArtStation", url: "https://www.artstation.com/artwork/Qxz6qZ" },
      { label: "Flowers and grass on ArtStation", url: "https://www.artstation.com/artwork/5WonQE" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/nordic-foliage/hero.webp",
      poster: "assets/img/projects/nordic-foliage/hero.webp",
      alt: "Stylized spruces in green, orange and teal around a sunny forest path"
    },
    thumb: "assets/img/projects/nordic-foliage/thumb.webp",

    breakdown: [
      {
        heading: "The plants",
        body: [
          "The set covers Norwegian plants drawn and modelled one by one: dandelions, blueberries, lingonberries, bellflowers and grass. They move in Unreal Engine with a moving material, so the scene sways without animating each plant."
        ]
      }
    ],

    gallery: [
      { group: "Environment", video: "assets/video/reachout/forest-path.mp4", caption: "Forest path", poster: "assets/video/reachout/forest-path-poster.webp", alt: "Clip: moving down a forest path between spruces, mossy boulders, grass and wildflowers" },
      { group: "Environment", src: "assets/img/projects/nordic-foliage/gallery-01-spruce-forest.webp", caption: "Spruce forest", alt: "Stylized spruces in green, orange and teal around a sunny forest path, cliffs behind" },
      { group: "Environment", src: "assets/img/projects/nordic-foliage/gallery-02-forest-path.webp", caption: "Path to the rock stacks", alt: "A bright stylized forest with tall spruces and a path winding towards rock stacks" },
      { group: "Environment", src: "assets/img/projects/nordic-foliage/gallery-03-blue-hour.webp", caption: "Blue hour", alt: "The spruces in a cool blue light, with mist over the valley" },
      { group: "Environment", src: "assets/img/projects/nordic-foliage/gallery-04-branches.webp", caption: "Through the branches", alt: "A forest path seen through spruce branches, a rock stack in the distance" },
      { group: "Environment", src: "assets/img/projects/nordic-foliage/gallery-05-undergrowth.webp", caption: "Undergrowth", alt: "Ferns, grass and flowers under a spruce at the foot of a mossy cliff" },
      { group: "Environment", src: "assets/img/projects/nordic-foliage/gallery-06-blue-spruces.webp", caption: "Blue spruces", alt: "Spruces in shades of blue against a misty cliff" },
      { group: "Environment", src: "assets/img/projects/nordic-foliage/gallery-07-dusk.webp", caption: "Dusk", alt: "Spruce silhouettes against a pink dusk sky, flowers in the grass", fit: "contain" },
      { group: "Assets", src: "assets/img/projects/nordic-foliage/gallery-08-spruce-lineup.webp", caption: "Spruce colour variants", alt: "Spruces in four colours side by side in front of a cliff", fit: "contain" },
      { group: "Assets", src: "assets/img/projects/nordic-foliage/gallery-09-flower-set.webp", caption: "Full plant set", alt: "The full set of hand-drawn flowers and plants laid out on a white floor" },
      { group: "Assets", src: "assets/img/projects/nordic-foliage/gallery-10-dandelion.webp", caption: "Dandelion", alt: "Two dandelions" },
      { group: "Assets", src: "assets/img/projects/nordic-foliage/gallery-11-blueberry.webp", caption: "Blueberry", alt: "Blueberry sprigs with berries" },
      { group: "Assets", src: "assets/img/projects/nordic-foliage/gallery-12-lingonberry.webp", caption: "Lingonberry", alt: "Lingonberry plants with red berries" },
      { group: "Assets", src: "assets/img/projects/nordic-foliage/gallery-13-bellflowers.webp", caption: "Bellflowers", alt: "Pink and blue bellflowers" },
      { group: "Assets", src: "assets/img/projects/nordic-foliage/gallery-14-grass.webp", caption: "Grass", alt: "Clumps of stylized grass" },
      { group: "Assets", src: "assets/img/projects/nordic-foliage/gallery-15-lupin.webp", caption: "Lupin: 4 triangles, 8 vertices", alt: "A single wild lupin in the Unreal Engine static mesh editor: a purple and white flower spike with green leaves on a tall stem, with stats showing 4 triangles and 8 vertices, and the mesh details panel beside it", fit: "contain" },
      { group: "Material", src: "assets/img/projects/nordic-foliage/gallery-16-material-instance.webp", caption: "Material instance: hue shift, tint and wind on one atlas texture", alt: "Unreal Engine material instance for the flowers: the lupin and a yellow flower bent in a wind test in the viewport, with parameters for hue shift, opacity, roughness, tint, the flower atlas texture and wind intensity, speed and weight", fit: "contain" },
      { group: "Material", src: "assets/img/projects/nordic-foliage/gallery-17-material-graph.webp", caption: "Master material: two-sided subsurface, hue shift and wind (5 texture samplers)", alt: "Unreal Engine master material for the flowers: a preview of a bending flower, material settings set to masked, subsurface and two-sided, and a node graph with a base colour group and a world position offset wind group, with stats showing 5 texture samplers", fit: "contain" }
    ],

    demo: null,
    video: null
  },


  {
    slug: "mocap-gnome",
    title: "Mocap and Control Rig Character",
    short: "Mocap Gnome",
    category: "Technical art",
    year: "2025",
    tagline: "A gnome made to test a rigging workflow and motion-capture animation with Cascadeur.",
    summary: "A gnome made to test out a rigging workflow and Cascadeur motion-capture animation: drawn in Procreate, rigged with Auto-Rig Pro for full body and face, animated from mocap in Cascadeur and brought into Unreal Engine for quick real-time animation.",

    role: "TODO",
    contributions: [
      "Character drawing in Procreate",
      "Full-body and face rig with Auto-Rig Pro in Blender",
      "Motion-capture animation in Cascadeur",
      "Real-time animation setup in Unreal Engine"
    ],
    platform: "Real-time character",
    teamSize: "TODO",
    length: "TODO",
    engine: "Unreal Engine",
    tools: ["Blender", "Cascadeur", "Procreate"],

    links: [
      { label: "On ArtStation", url: "https://www.artstation.com/artwork/JrJLAA" }
    ],

    hero: {
      type: "video",
      src: "assets/video/mocap-gnome/auto-rig-pro.mp4",
      poster: "assets/video/mocap-gnome/auto-rig-pro-poster.webp",
      alt: "Clip: the gnome rigged with Auto-Rig Pro for full body and face, posing in Blender"
    },
    thumb: "assets/img/projects/mocap-gnome/thumb.webp",

    breakdown: [

    ],

    gallery: [
      { group: "Animation", video: "assets/video/mocap-gnome/unreal-animation.mp4", caption: "Real-time animation in Unreal", poster: "assets/video/mocap-gnome/unreal-animation-poster.webp", alt: "Clip: quick real-time animation of the gnome in Unreal Engine, among floating rocks" },
      { group: "Animation", video: "assets/video/mocap-gnome/cascadeur-mocap.mp4", caption: "Motion capture in Cascadeur", poster: "assets/video/mocap-gnome/cascadeur-mocap-poster.webp", alt: "Clip: motion capture in Cascadeur, the gnome's rig following the reference video" },
      { group: "Character", src: "assets/img/projects/mocap-gnome/gallery-04-title-card.webp", caption: "Title card", alt: "Title card: character motion capture and Control Rig", fit: "contain" },
      { group: "Character", src: "assets/img/projects/mocap-gnome/gallery-05-drawing.webp", caption: "Original drawing", alt: "The original Procreate drawing of the gnome saying hello", fit: "contain" }
    ],

    demo: null,
    video: null
  },

  {
    slug: "vr-gunrange",
    title: "VR Gunrange",
    category: "Game dev",
    year: "2026",
    tagline: "A VR gun range in Unreal Engine with a rigged gun, magazines and physics-driven recoil.",
    summary: "An Unreal Engine VR project built on my own VR system: a rigged gun with hand-grab animation, a slot system for the magazine, and bullet and gun physics for real recoil, with bullets applying radial force to what they hit.",

    role: "TODO",
    contributions: [
      "Built on my own VR system",
      "A rigged gun with hand-grab animation",
      "A slot system for the gun’s magazine",
      "Bullet and gun physics for recoil and radial force",
      "A simple VR-friendly model and texture"
    ],
    platform: "VR",
    teamSize: "TODO",
    length: "TODO",
    engine: "Unreal Engine",
    tools: ["Blender", "Blueprints"],

    links: [
      { label: "On ArtStation", url: "https://www.artstation.com/artwork/8BzAvm" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/vr-gunrange/hero.webp",
      poster: "assets/img/projects/vr-gunrange/hero.webp",
      alt: "The VR-friendly gun model and its painted texture"
    },
    thumb: "assets/img/projects/vr-gunrange/thumb.webp",

    breakdown: [

    ],

    gallery: [
      { src: "assets/img/projects/vr-gunrange/gallery-01-painted-gun.webp", caption: "Gun model and texture", alt: "The VR-friendly gun model and its painted texture" },
      { src: "assets/img/projects/vr-gunrange/gallery-02-gun-rig.webp", caption: "Gun rig", alt: "The gun rigged in Blender" }
    ],

    demo: null,
    video: {
      youtubeId: "1YLHPVsarm8",
      hero: true,
      poster: "assets/img/projects/vr-gunrange/poster-video.webp",
      title: "Gameplay: the magazine-dependent gun and more"
    }
  },

  {
    slug: "machine-vise",
    title: "Machine Vise",
    short: "Machine Vise",
    category: "Physical products",
    year: "TODO",
    tagline: "A machine vise modelled as a full SolidWorks assembly, from base plate and sliding jaw to spindle and handle.",
    summary: "A machine vise built as a SolidWorks assembly of ten numbered parts, modelled for production: ISO fits on the sliding and rotating joints, metric threads, bronze bearing parts where the spindle turns, and steel jaw plates with 90° V-grooves for holding round stock.",

    role: "TODO",
    contributions: [
      "Part modelling and assembly with mates in SolidWorks",
      "Numbered part structure for production drawings (1004-01 to 1004-06)",
      "Fits, threads and materials specified in the model",
      "Technical drawings with tolerances, thread callouts and title blocks"
    ],
    platform: "Physical product",
    teamSize: "TODO",
    length: "TODO",
    engine: "SolidWorks",
    tools: [],

    metrics: [
      { label: "Parts", value: "10 unique, 12 in the assembly" },
      { label: "Materials", value: "S355 steel, tin bronze" },
      { label: "Jaw plates", value: "110 × 30 × 10 mm" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/machine-vise/hero.webp",
      poster: "assets/img/projects/machine-vise/hero.webp",
      alt: "A render of the machine vise in brushed steel with black jaw plates and a T-handle, on a wooden workbench"
    },
    thumb: "assets/img/projects/machine-vise/thumb.webp",

    breakdown: [
      {
        heading: "The assembly",
        body: [
          "The vise is made up of numbered parts: a base plate, a sliding jaw that runs on two guide rods, stoppers at each end, a spindle turned by a T-handle, a pressure ring and an inner bushing, and two replaceable steel jaw plates, one plain and one with a groove for holding round stock. The parts are mated in a single assembly, so the sliding jaw moves with the spindle."
        ]
      },
      {
        heading: "Fits, threads and materials",
        body: [
          "The features are named after what they are for, and carry the tolerances they would need in production. The sliding jaw has Ø16 F8 holes for the guide rods and a Ø9 H7 bore for the spindle bushing, which is Ø9 h6 with a flange. The base plate has an M16×2 threaded hole for the spindle and M6×1-6H holes for fixing the jaw plates.",
          "The pressure ring and inner bushing, where the spindle turns, are tin bronze; the steel parts are S355 structural steel (S355J2G3 for the base plate, S355J0 for the spindle), as specified on the drawings. The grooved jaw plate has 90° V-grooves both along and across it, so it can hold round bars in either direction, and the handle is a Ø10 × 130 mm rod."
        ]
      }
    ],

    gallery: [
      { group: "Render", src: "assets/img/projects/machine-vise/gallery-00-render-workbench.webp", caption: "On the workbench", alt: "A render of the machine vise in brushed steel with black jaw plates and a T-handle, on a wooden workbench" },
      { group: "Render", src: "assets/img/projects/machine-vise/gallery-06-render-workbench-warm.webp", caption: "On the corner of a workbench, in warm light", alt: "A render of the machine vise in warm light on the corner of a thick wooden workbench, with wood shavings, a carved wooden monkey head, loose blades and the front of the pink and black Hypersonic tool behind it" },
      { group: "Render", video: "assets/video/machine-vise/spin-shaded.mp4", caption: "360° turntable of the assembly", poster: "assets/video/machine-vise/spin-shaded-poster.webp", alt: "Clip: the vise assembly turning slowly through 360 degrees in SolidWorks, shaded with edges", fit: "contain" },
      { group: "Render", video: "assets/video/machine-vise/clamping.mp4", caption: "Clamping: the spindle screws in and out", poster: "assets/video/machine-vise/clamping-poster.webp", alt: "Clip: the T-handle turns the spindle six times, moving the sliding jaw 12 mm toward the fixed jaw and back again, 2 mm per turn on the M16×2 thread", fit: "contain" },
      { group: "CAD", video: "assets/video/machine-vise/spin-wire.mp4", caption: "360° turntable in wireframe", poster: "assets/video/machine-vise/spin-wire-poster.webp", alt: "Clip: wireframe of the vise assembly turning slowly through 360 degrees, showing every internal edge", fit: "contain" },
      { group: "CAD", src: "assets/img/projects/machine-vise/gallery-01-assembly.webp", caption: "Assembly and feature tree in SolidWorks", alt: "The machine vise assembly in SolidWorks, with the feature tree listing the numbered parts from 1004-01 base plate to 1004-06 steel jaws", fit: "contain" },
      { group: "CAD", src: "assets/img/projects/machine-vise/gallery-02b-hidden-lines.webp", caption: "Hidden lines visible: bores, threads and bushing", alt: "Line view of the vise assembly from the front with hidden lines shown, revealing the guide rod bores, the threaded spindle bore and the bronze bushing inside the sliding jaw", fit: "contain" },
      { group: "CAD", src: "assets/img/projects/machine-vise/gallery-02c-wireframe.webp", caption: "Wireframe from the handle side", alt: "Wireframe view of the vise assembly from the handle side, showing every edge of the base, sliding jaw, guide rods, spindle and T-handle", fit: "contain" },
      { group: "CAD", src: "assets/img/projects/machine-vise/gallery-02-feature-trees.webp", caption: "Feature trees: fits, threads and materials for every part", alt: "The SolidWorks feature trees for every part of the vise side by side, with named features such as Hull 2xØ16 F8, Hull Ø9 H7, M16x2 gjengehull and V-spor 90 grader, materials, and the list of mates", fit: "contain" },
      { group: "Drawings", src: "assets/img/projects/machine-vise/gallery-03-drawing-base-plate.webp", caption: "Drawing: base plate (1004-01)", alt: "A3 technical drawing of the vise base plate in S355J2G3 steel: three views and a top view with dimensions, 2× Ø14 H7 holes, an M16×2 thread, 2× M6×1-6H holes, counterbores, typical radii and an isometric view", fit: "contain" },
      { group: "Drawings", src: "assets/img/projects/machine-vise/gallery-04-drawing-spindle.webp", caption: "Drawing: spindle (1004-04-7)", alt: "A4 technical drawing of the spindle in S355J0 steel: 180 mm long with an M16×2-6g thread, Ø20 head with a Ø10.5 cross hole for the handle, an M6×1-6H tapped end, a 2×45° chamfer and an isometric view", fit: "contain" },
      { group: "Drawings", src: "assets/img/projects/machine-vise/gallery-05-drawing-bushing.webp", caption: "Drawing: inner bushing (1004-05-12)", alt: "A4 technical drawing at 5:1 of the flanged inner bushing in tin bronze: Ø9 h6 body, Ø14 flange, Ø6.5 bore, 16 mm long, with an isometric view", fit: "contain" }
    ],

    demo: null,
    video: null
  },

  {
    slug: "kaffetrakter",
    title: "Kaffetrakter",
    short: "Kaffetrakter",
    category: "Physical products",
    year: "TODO",
    tagline: "A coffee maker modelled as a SolidWorks assembly, from water tank and pump to swing arm, filter cone and carafe.",
    summary: "Kaffetrakter is a coffee maker modelled as a full SolidWorks assembly. Water goes from a glass tank through a pump and up a riser pipe to a swing arm with a shower head over the filter cone. The cone sits in a holder with a spring-loaded drip-stop lever, above a glass carafe on a base with a power switch and a button.",

    role: "TODO",
    contributions: [
      "Part modelling and assembly with mates in SolidWorks",
      "Renders of the finished design in a kitchen setting"
    ],
    platform: "Physical product",
    teamSize: "TODO",
    length: "TODO",
    engine: "SolidWorks",
    tools: [],

    metrics: [
      { label: "Components", value: "15 in the assembly" }
    ],

    hero: {
      type: "image",
      src: "assets/img/projects/kaffetrakter/hero-studio.webp",
      poster: "assets/img/projects/kaffetrakter/hero-studio.webp",
      alt: "A render of the red and black coffee maker on a black background: a glass water tank with a red lid and litre scale, a chrome riser pipe and swing arm, and a dark filter cone in a red holder over a glass carafe"
    },
    thumb: "assets/img/projects/kaffetrakter/thumb-studio.webp",

    breakdown: [
      {
        heading: "The assembly",
        body: [
          "The assembly is built from named parts: a base (sokkel) with feet, a power switch and a toggle button, a water tank with a lid, a glass riser pipe with a pump, a swing arm with a shower head, a filter cone in a cone holder on a pivot pin, a drip-stop lever with a return spring, and a carafe with a lid. The parts are mated together, so the assembly works as one product rather than a set of loose models."
        ]
      }
    ],

    gallery: [
      { group: "Render", src: "assets/img/projects/kaffetrakter/gallery-00-render-front.webp", caption: "From the front", alt: "A render of the coffee maker from the front on a light stone counter: the glass water tank, the chrome riser pipe and swing arm, the terracotta filter cone over a clear glass carafe, and two red controls on the dark base" },
      { group: "Render", src: "assets/img/projects/kaffetrakter/gallery-05-render-red-kitchen.webp", caption: "Red and black version, in warm light", alt: "A render of the coffee maker in black with red lids and a red cone holder, on a kitchen counter in low warm light: a 0 to 2 litre scale on the water tank, a white logo on the base, a red switch marked bloom, a lit red on button, and a cup of coffee in front" },
      { group: "CAD", video: "assets/video/kaffetrakter/assembly.mp4", caption: "Walkthrough of the assembly in SolidWorks", poster: "assets/video/kaffetrakter/assembly-poster.webp", alt: "Clip: a screen recording in SolidWorks moving around the coffee maker assembly, selecting parts, moving the carafe off the base and cutting a section view through the middle", fit: "contain" },
      { group: "CAD", src: "assets/img/projects/kaffetrakter/gallery-03-assembly.webp", caption: "Assembly and feature tree in SolidWorks", alt: "The coffee maker assembly in SolidWorks with the feature tree listing its parts: Sokkel, Strømbryter, Vanntank, Glassrør med pumpe, Traktholder, Trakt, Dreietapp, Dryppstoppspak, Kanne, Kannelokk, Returfjær, Svingarm med dusjhode, Vanntanklokk, Toggle Knapp and Underføtter", fit: "contain" },
      { group: "CAD", src: "assets/img/projects/kaffetrakter/gallery-04-section.webp", caption: "Section view through the assembly", alt: "A section view of the coffee maker cut by a plane through the middle, showing the inside of the water tank, the riser pipe, the filter cone and the carafe", fit: "contain" }
    ],

    demo: null,
    video: null
  },

  {
    slug: "f450-drone",
    title: "F450 Drone",
    short: "F450 Drone",
    category: "Physical products",
    year: "2025",
    tagline: "An F450-size quadcopter frame modelled in SolidWorks, with ribbed arms, built-in landing legs and a two-plate centre.",
    summary: "A quadcopter frame in the F450 size class, built as a SolidWorks assembly: four identical arms with motor mounts, lightening ribs and landing legs, held between a top plate and a bottom plate that carry the electronics. The arms are specified in PETG.",

    role: "CAD design; assembly and testing with a partner",
    contributions: [
      "All CAD in SolidWorks: the arm, with lofts, combined bodies and cut-outs, and the frame assembly",
      "Built and tested the drone together with my project partner"
    ],
    platform: "Physical product",
    teamSize: "2",
    length: "TODO",
    engine: "SolidWorks",
    tools: [],

    hero: {
      type: "image",
      src: "assets/img/projects/f450-drone/hero.webp",
      poster: "assets/img/projects/f450-drone/hero.webp",
      alt: "SolidWorks model of a quadcopter frame: four green ribbed arms with motor mounts and landing legs, a dark top plate and a pink bottom plate"
    },
    thumb: "assets/img/projects/f450-drone/thumb.webp",

    breakdown: [
      {
        heading: "The frame",
        body: [
          "Each arm is one part, reused four times in the assembly. It ends in a motor mount with a pattern of cut-outs, has a ribbed underside to keep the weight down, and a landing leg built into the arm itself. The arms are clamped between a top plate and a larger bottom plate, which has slots and holes for mounting the flight electronics and battery.",
          "This was a two-person project. I did all the CAD, and we assembled and tested the drone together."
        ]
      }
    ],

    gallery: [
      { group: "Build", src: "assets/img/projects/f450-drone/gallery-02-printed-frame.webp", caption: "The 3D-printed frame, assembled", alt: "The finished drone frame on a wooden floor: four white printed arms with a lattice of ribs and built-in landing legs, clamped between teal top and bottom plates" },
      { group: "Turntable", video: "assets/video/f450-drone/spin-shaded.mp4", caption: "360° turntable of the frame", poster: "assets/video/f450-drone/spin-shaded-poster.webp", alt: "Clip: the F450 drone frame turning slowly through 360 degrees in SolidWorks, shaded", fit: "contain" },
      { group: "Turntable", video: "assets/video/f450-drone/spin-wire.mp4", caption: "360° turntable in wireframe", poster: "assets/video/f450-drone/spin-wire-poster.webp", alt: "Clip: wireframe of the F450 drone frame turning through 360 degrees, showing the ribs inside the arms", fit: "contain" },
      { group: "CAD", src: "assets/img/projects/f450-drone/gallery-01-assembly.webp", caption: "Assembly and arm feature tree in SolidWorks", alt: "The F450 drone frame assembly in SolidWorks, with the feature tree of the PETG arm part on the left: extrudes, lofts, combines, cut-lofts and fillets", fit: "contain" },
      { group: "Drawings", src: "assets/img/projects/f450-drone/gallery-03-arm-drawing.webp", caption: "Detail drawing of the PETG arm", alt: "A dimensioned A3 detail drawing of the drone arm: side, top and end views, sections A-A and B-B, and an enlarged view of the propeller mount", fit: "contain" }
    ],

    demo: null,
    video: null
  },

  {
    slug: "nordlys-midi-controller",
    hidden: true,   /* draft: off the site for visitors until it is ready; delete this line to publish */
    title: "Nordlys MIDI Controller",
    short: "Nordlys",
    category: "Physical products",
    year: "TODO",
    tagline: "A 3D-printed MIDI controller that plays music in FL Studio and drives a real-time aurora light show in Unreal Engine.",
    summary: "TODO — two or three sentences: what Nordlys is, what it controls, and what you can try on this page.",

    role: "TODO — e.g. Solo: design, CAD, electronics, firmware, Unreal scene and web demo",
    contributions: [
      "TODO — concept sketches, clay grip model and moodboard",
      "TODO — housing designed in SolidWorks to print without supports, with a translucent top for the LEDs",
      "TODO — electronics: Raspberry Pi Pico as a USB MIDI device, keys, encoders, a fader and WS2812 LEDs",
      "TODO — firmware, including LED colours sent back from Unreal",
      "TODO — aurora light show in Unreal Engine, driven by MIDI",
      "TODO — browser demo in Three.js with Web Audio and Web MIDI",
      "TODO — logo, key symbols, packaging and manual"
    ],
    platform: "Physical product + Unreal Engine + web",
    teamSize: "TODO",
    length: "TODO",
    engine: "TODO — SolidWorks + Unreal Engine 5",
    tools: ["TODO — Blender", "TODO — Raspberry Pi Pico (CircuitPython or Arduino)", "TODO — Three.js", "TODO — FL Studio", "TODO — Bambu Lab"],

    hero: {
      type: "image",
      src: "assets/img/projects/nordlys-midi-controller/hero.svg",
      poster: "assets/img/projects/nordlys-midi-controller/hero.svg",
      alt: "TODO — hands on the controller in front, the aurora scene on the screen behind"
    },
    thumb: "assets/img/projects/nordlys-midi-controller/thumb.svg",

    breakdown: [
      { heading: "The idea", body: ["TODO — why a controller that drives both sound and light, and the Nordic look shared with Snøstjerne."] },
      { heading: "Designing the housing", body: ["TODO — form, grip tests, printing without supports, the translucent top and TPU feet."] },
      { heading: "Electronics and firmware", body: ["TODO — the Pico as a driverless USB MIDI device, the wiring, and LEDs that answer both key presses and Unreal."] },
      { heading: "The light show", body: ["TODO — which knob drives what in the Unreal scene: aurora intensity, colour, light pulses on the drum keys."] },
      { heading: "Play it in the browser", body: ["TODO — the Three.js demo: play with mouse or keyboard, or plug in your own MIDI controller."] }
    ],

    gallery: [
      { group: "Concept", src: "assets/img/projects/nordlys-midi-controller/gallery-01-concept.svg", caption: "TODO — Sketches, clay grip model and moodboard", alt: "TODO — describe this picture" },
      { group: "CAD", src: "assets/img/projects/nordlys-midi-controller/gallery-02-cad.svg", caption: "TODO — SolidWorks model, exploded view and section", alt: "TODO — describe this picture" },
      { group: "Prototype", src: "assets/img/projects/nordlys-midi-controller/gallery-03-prototype.svg", caption: "TODO — 3D-printed housing and first assembly", alt: "TODO — describe this picture" },
      { group: "Electronics", src: "assets/img/projects/nordlys-midi-controller/gallery-04-electronics.svg", caption: "TODO — Pico, switches, encoders and LEDs on the board", alt: "TODO — describe this picture" },
      { group: "Light show", src: "assets/img/projects/nordlys-midi-controller/gallery-05-lightshow.svg", caption: "TODO — The Unreal Engine aurora scene driven by the controller", alt: "TODO — describe this picture" },
      { group: "Branding", src: "assets/img/projects/nordlys-midi-controller/gallery-06-branding.svg", caption: "TODO — Logo, key symbols and packaging", alt: "TODO — describe this picture" }
    ],

    demo: null,
    video: null
  }
];

/* ---------------------------------------------------------------------------
   SITE-WIDE SETTINGS — used by the sidebar and footer on every page.

   Note: the hero and About text live as plain HTML in index.html, not here.
   They only appear on one page, and keeping them as real markup means they are
   readable by search engines and by anyone with JavaScript disabled.
   --------------------------------------------------------------------------- */
window.SITE = {
  name: "Snorre Wiken Langfeldt",
  role: "Technical Artist & Real-Time 3D Developer",
  location: "Oslo, Norway",

  /* One line above the contact links at the end of the home page. */
  contactLine: "",   /* a line above the contact links; leave empty for none */

  /* Optional: shown under that line once set, e.g. "Available for contract
     work from January 2027". Leave as TODO and visitors will not see it. */
  availability: "TODO \u2014 e.g. Available for contract work from January 2027",

  /* Contact links. Set `url` to null to hide a link entirely. Links whose
     url still starts with TODO are hidden from visitors (draft mode shows
     them). The first three labels here are also shown at the top of the
     sidebar, right under your name. */
  primaryLinks: ["Email", "LinkedIn", "CV"],
  links: [
    { label: "Email",      url: "mailto:snorrelangfeldt@gmail.com" },
    { label: "LinkedIn",   url: "https://www.linkedin.com/in/snorrewl/" },
    { label: "CV",         url: "TODO — assets/cv.pdf" },
    { label: "GitHub",     url: "https://github.com/snorre42" },
    { label: "ArtStation", url: "https://www.artstation.com/snorre" },
    { label: "SoundCloud", url: "https://soundcloud.com/snowray" }
  ]
};

/* ---------------------------------------------------------------------------
   ARTSTATION — a tile grid on the home page, each tile opening the piece on
   ArtStation. Covers are saved locally in assets/img/artstation/ (square,
   480 px) so the page asks nothing of ArtStation until someone clicks.
   Set to null to hide the section.
   --------------------------------------------------------------------------- */
window.ARTSTATION = {
  url: "https://www.artstation.com/snorre",
  projects: [
    { title: "Flight-Sim Project", url: "https://www.artstation.com/artwork/o0bW9J", image: "assets/img/artstation/flight-sim-project.webp" },
    { title: "The Living Rocks: rig and movement system", url: "https://www.artstation.com/artwork/Jweb4n", image: "assets/img/artstation/the-living-rocks.webp" },
    { title: "Stylized Nordic Spruces and foliage", url: "https://www.artstation.com/artwork/Qxz6qZ", image: "assets/img/artstation/stylized-nordic-spruce.webp" },
    { title: "Reachout: adventure parkour and climbing game", url: "https://www.artstation.com/artwork/gRYY6L", image: "assets/img/artstation/reachout.webp" },
    { title: "Showreel, 30 s version | Unreal Engine", url: "https://www.artstation.com/artwork/ZlNNYm", image: "assets/img/artstation/showreel.webp" },
    { title: "Nexo: flying game concept", url: "https://www.artstation.com/artwork/GeqZYQ", image: "assets/img/artstation/nexo.webp" },
    { title: "Bosch Hypersonic: power tool concept", url: "https://www.artstation.com/artwork/49zGXk", image: "assets/img/artstation/bosch-hypersonic.webp" },
    { title: "Headlamp and detachable torch", url: "https://www.artstation.com/artwork/BXQZGl", image: "assets/img/artstation/headlamp-torch.webp" },
    { title: "Oasis Temple", url: "https://www.artstation.com/artwork/8bE5Qm", image: "assets/img/artstation/oasis-temple.webp" },
    { title: "Hand-drawn stylized Norwegian flowers and grass", url: "https://www.artstation.com/artwork/5WonQE", image: "assets/img/artstation/norwegian-flowers.webp" },
    { title: "Arctic Troll Base: UE environment", url: "https://www.artstation.com/artwork/1xYPkG", image: "assets/img/artstation/arctic-troll-base.webp" },
    { title: "VR system, obstacles and ChatGPT characters", url: "https://www.artstation.com/artwork/PX1E0B", image: "assets/img/artstation/vr-system.webp" },
    { title: "VR Gunrange", url: "https://www.artstation.com/artwork/8BzAvm", image: "assets/img/artstation/vr-gunrange.webp" },
    { title: "Mocap and Control Rig character", url: "https://www.artstation.com/artwork/JrJLAA", image: "assets/img/artstation/mocap-gnome.webp" },
    { title: "McLaren concept art: “UFO Concept”", url: "https://www.artstation.com/artwork/AlKQbo", image: "assets/img/artstation/mclaren-ufo-concept.webp" },
    { title: "Arches of the Oasis", url: "https://www.artstation.com/artwork/w0Kv8Y", image: "assets/img/artstation/arches-of-the-oasis.webp" },
    { title: "Shaver holder: Unreal Engine product configurator", url: "https://www.artstation.com/artwork/8wKlyw", image: "assets/img/artstation/shaver-configurator.webp" }
  ]
};

/* ---------------------------------------------------------------------------
   MUSIC PLAYER — the player in the sidebar has two possible sources.

   1. SOUNDCLOUD (recommended). Point `url` at a track or a playlist/set:
        https://soundcloud.com/<user>/<track>
        https://soundcloud.com/<user>/sets/<playlist>
      The site keeps its own controls and drives a hidden SoundCloud widget
      underneath. Nothing from SoundCloud is loaded until play is pressed.
      `title` / `artist` are what the player shows before the first play;
      after that it shows real track titles, artist names and artwork.
      `count` is optional: the number of tracks, shown as "01 / 08" before
      the playlist has loaded.

   2. FILES. Leave SOUNDCLOUD.url as "TODO" (or delete SOUNDCLOUD) and list
      self-hosted audio in TRACKS below. Files go in assets/audio/. MP3 works
      everywhere; a 320 kbps MP3 is ~2.4 MB per minute.

   Either source persists position across pages. Remove the player entirely
   with: window.SOUNDCLOUD = null; window.TRACKS = [];
   --------------------------------------------------------------------------- */

/* ---------------------------------------------------------------------------
   SONGS — the music page (music.html) and the Music column in the header.
   One entry per track, newest first. Only `url` is required: paste the
   SoundCloud link of the track. Everything else is optional.
     url     "https://soundcloud.com/<user>/<track>"
     title   shown on the page and in the header (defaults to the link's name)
     artist  shown under the title
     year    "2026"
     note    a line about the track
   Each song gets a SoundCloud player on the music page.
   --------------------------------------------------------------------------- */
window.SONGS = [
  {
    url:    "https://soundcloud.com/snowray/backup-the-dance",
    title:  "Runner",
    artist: "Snowray"
  },
  {
    url:    "https://soundcloud.com/snowray/waterworld",
    title:  "WaterWorld",
    artist: "Snowray"
  },
  {
    url:    "https://soundcloud.com/snowray/manos",
    title:  "Manos",
    artist: "Snowray"
  },
  {
    url:    "https://soundcloud.com/snowray/monaglitcha",
    title:  "Glitch",
    artist: "Snowray"
  },
  {
    url:    "https://soundcloud.com/snowray/falling-abyss-wip",
    title:  "Falling Abyss",
    artist: "Snowray"
  },
  {
    url:    "https://soundcloud.com/snowray/seasoned-chicken",
    title:  "Permafrost",
    artist: "Snowray"
  },
  {
    url:    "https://soundcloud.com/snowray/fobi",
    title:  "Fobia",
    artist: "Snowray"
  }
];

/* ---------------------------------------------------------------------------
   COMEDY — the comedy page (comedy.html) and the Comedy column in the header.
   One entry per video, newest first. Only `url` is required: paste the link.
     url     a YouTube video or Short:
               "https://www.youtube.com/watch?v=<id>"
               "https://youtu.be/<id>"
               "https://www.youtube.com/shorts/<id>"
             or any other link (TikTok, Instagram, X, Vimeo…), which is
             shown as a card that opens it.
     title   shown on the page and in the header
     year    "2026"
     note    a line about it
   YouTube videos play on the page (nothing loads from YouTube until someone
   presses play); Shorts get a tall 9:16 player.
   --------------------------------------------------------------------------- */
window.COMEDY = [
  /* { url: "https://www.youtube.com/watch?v=…", title: "…", year: "2026" }, */
];

/* The player bar under the header is off: the music page has the songs now.
   To bring it back, set SOUNDCLOUD to a track or playlist again, e.g.
   window.SOUNDCLOUD = { url: "https://soundcloud.com/snowray/backup-the-dance",
                         title: "Runner", artist: "Snowray", count: 1 }; */
window.SOUNDCLOUD = null;

window.TRACKS = [];
