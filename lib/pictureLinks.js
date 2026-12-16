// Which pictures and science diagrams fit each sub-strand, taken from the learning outcomes
// and the content named in the loaded designs. Keyed by learning area, grade and sub-strand code.
// A plain id is a library picture; "circuit", "atom", "ray_diagram", "wave" and "food_web" are figure types.
// When every chosen sub-strand has a design, the AI is offered only what is linked here.

export const LINKED_TYPES = ["circuit", "atom", "ray_diagram", "wave", "food_web", "dimensioning", "plain_scale", "oblique", "map", "compass_rose", "sketch_map", "pyramid"];

const HAZARD_SIGNS = ["sign_flammable", "sign_toxic", "sign_corrosive", "sign_explosive", "sign_radioactive", "sign_harmful", "sign_oxidising", "sign_carcinogenic"];
const WEATHER = ["weather_sunny", "weather_cloudy", "weather_partly", "weather_rainy", "weather_windy"];
const LINES = ["line_straight", "line_curved", "line_zigzag", "line_wavy", "line_dotted", "line_spiral"];
const SHAPES = ["shape_circle", "shape_square", "shape_triangle", "shape_rectangle", "shape_oval"];
const FARM_ANIMALS = ["cow", "goat", "sheep", "chicken", "rabbit", "donkey", "pig", "camel"];
const PETS = ["dog", "cat"];
const FOODS = ["maize_cob", "beans", "egg", "milk", "bread", "sweet_potato", "ugali_plate", "meat", "banana", "orange", "kale", "carrot"];
const FRUITS_VEG = ["banana", "mango", "orange", "avocado", "tomato", "carrot", "cabbage", "kale"];
const COMPUTER = ["monitor", "keyboard", "mouse", "system_unit", "printer", "flash_disk", "scanner", "speakers", "microphone", "webcam"];
const TEETH = ["tooth_incisor", "tooth_canine", "tooth_premolar", "tooth_molar", "tooth_section"];
const NOTES = ["note_semibreve", "note_minim", "note_crotchet", "note_quaver", "note_quaver_pair"];
const RESTS = ["rest_semibreve", "rest_minim", "rest_crotchet", "rest_quaver"];
const DOTTED = ["note_dotted_minim", "note_dotted_crotchet"];
const HEATING = ["bunsen_burner", "tripod_gauze", "test_tube_holder", "heating_test_tube", "beaker", "thermometer"];
const TRANSPORT = ["head_load", "donkey_sacks", "camel_caravan", "dugout_canoe", "ox_cart", "bicycle_passenger", "boda_boda", "matatu", "train_railway", "aeroplane", "cargo_ship", "lorry_goods"];
const COINS = ["coin_1", "coin_5", "coin_10", "coin_20"];
const SHOP = ["sweet", "eraser", "exercise_book", "pencil", "bread", "milk", "shop_kiosk", "fruit_stall", "tin_piggy_bank"];
const FULL_EMPTY = ["bucket_full", "bucket_empty", "glass_full", "glass_empty", "glass_half", "bottle_full", "bottle_empty", "cup"];
const HEAVY_LIGHT = ["balance_scale", "feather", "big_stone", "small_leaf", "brick"];
const FIXED_UNITS = { length: ["measuring_ruler", "measuring_tape"], mass: ["balance_scale", "kitchen_scale", "sugar_1kg"], capacity: ["bottle_1litre", "jug_measure", "jerrycan", "bucket_full"] };

export const PICTURE_LINKS = {
  "Mathematical Activities": {
    1: {
      "1.1": [...FARM_ANIMALS, ...PETS, ...FRUITS_VEG, "shape_circle", "shape_triangle", "shape_rectangle"],
      "1.2": [...FARM_ANIMALS, ...FRUITS_VEG],
      "2.1": ["hand_span", "pacing_steps", "pencil"],
      "2.2": [...FARM_ANIMALS, ...FRUITS_VEG, ...HEAVY_LIGHT],
      "2.3": ["jerrycan", "clay_pot", "sufuria", "basin", "milk", ...FULL_EMPTY],
      "2.4": ["wall_calendar"],
      "2.5": [...COINS, "money_50", ...SHOP],
      "3.1": ["line_straight", "line_curved"],
      "3.2": ["shape_circle", "shape_triangle", "shape_rectangle"],
    },
    2: {
      "1.1": [...FARM_ANIMALS, ...FRUITS_VEG],
      "1.2": [...FARM_ANIMALS, ...FRUITS_VEG],
      "1.3": [...FARM_ANIMALS, ...FRUITS_VEG],
      "1.4": [...FARM_ANIMALS, ...FRUITS_VEG],
      "1.5": [...FARM_ANIMALS, ...FRUITS_VEG],
      "1.6": [...FARM_ANIMALS, ...FRUITS_VEG],
      "1.7": ["shape_circle", "shape_square", "shape_rectangle", ...FRUITS_VEG],
      "2.1": [...FIXED_UNITS.length, "pencil"],
      "2.2": [...FARM_ANIMALS, ...FRUITS_VEG, ...FIXED_UNITS.mass],
      "2.3": ["jerrycan", "clay_pot", "sufuria", "basin", "milk", ...FIXED_UNITS.capacity],
      "2.4": ["wall_calendar"],
      "2.5": [...COINS, "money_50", "money_100", ...SHOP],
      "3.1": ["line_straight", "line_curved"],
      "3.2": ["shape_circle", "shape_square", "shape_triangle", "shape_rectangle"],
    },
    3: {
      "1.1": [...FARM_ANIMALS, ...FRUITS_VEG, "race_places"],
      "1.3": [...FARM_ANIMALS, ...FRUITS_VEG],
      "2.1": FIXED_UNITS.length,
      "2.2": [...FARM_ANIMALS, ...FRUITS_VEG, ...FIXED_UNITS.mass],
      "2.3": ["jerrycan", "clay_pot", "sufuria", "basin", "milk", ...FIXED_UNITS.capacity],
      "2.5": [...COINS, "money_50", "money_100", "money_200", "money_500", "money_1000", ...SHOP],
      "3.1": ["pointing_right", "child_walking"],
      "3.2": ["shape_circle", "shape_square", "shape_triangle", "shape_rectangle"],
    },
  },
  "Integrated Science": {
    7: {
      // Hazard symbols, accidents and First Aid, safety measures.
      "1.2": [...HAZARD_SIGNS, "sign_wear_goggles", "sign_first_aid", "sign_no_naked_flames", "sign_no_smoking", "fire_extinguisher"],
      // Apparatus for heating, mass, temperature, length, volume, weight, magnification and time; microscope; Bunsen burner.
      "1.3": ["beaker", "conical_flask", "test_tube", "test_tube_rack", "test_tube_holder", "bunsen_burner", "tripod_gauze", "heating_test_tube",
        "beam_balance", "electronic_balance", "thermometer", "ruler", "measuring_cylinder", "burette", "pipette", "spring_balance",
        "hand_lens", "light_microscope", "stopwatch", "dropper", "spatula", "evaporating_dish", "filter_funnel", "round_bottom_flask", "gas_jar", "retort_stand"],
      // Separating homogeneous mixtures: evaporation, crystallisation, distillation, chromatography.
      "2.1": ["evaporation", "distillation", "chromatography", "evaporating_dish", "round_bottom_flask", "thermometer", "bunsen_burner", "tripod_gauze", "beaker"],
      // Litmus and indicators from plant extracts.
      "2.2": ["dropper", "test_tube", "test_tube_rack", "beaker", "conical_flask", "filter_funnel", "filtration", "spatula"],
      // Human excretory system: the skin and the urinary system.
      "3.2": ["urinary_system", "skin_section"],
      "4.1": ["circuit"],
      "4.2": ["bar_magnet", "magnets_pair"],
    },
    8: {
      // Boiling and melting points, effect of impurities.
      // Particles in solids, liquids and gases; boiling and melting points.
      "1.2": [...HEATING, "particles_solid", "particles_liquid", "particles_gas"],
      // Fire triangle and ways of putting out fire.
      "1.3": ["fire_triangle", "fire_extinguisher", "sign_flammable", "sign_no_naked_flames"],
      // Cells as seen under a light microscope.
      "2.1": ["light_microscope", "hand_lens", "plant_cell", "animal_cell"],
      // Demonstrating diffusion and osmosis.
      "2.2": ["diffusion", "osmosis_visking", "potato_osmometer", "beaker"],
      // Pressure in liquids increases with depth.
      "3.2": ["liquid_pressure"],
      // Renewable and non-renewable sources of energy.
      "3.1": ["solar_panel", "wind_turbine", "hydro_dam", "charcoal_jiko", "candle"],
    },
    9: {
      "1.1": ["atom"],
      // Conditions for rusting.
      "1.2": ["rust_tap_water", "rust_oil", "rust_dry"],
      // Softening hard water: boiling, distillation.
      "1.3": ["distillation", "bunsen_burner", "tripod_gauze", "beaker", "conical_flask"],
      // Outside of a leaf, cells with chloroplasts; teeth; parts of a flower.
      "2.1": ["leaf_outside", "leaf_section", "chloroplast", "plant_cell"],
      "2.2": [...TEETH, "digestive_system"],
      "2.3": ["flower_section"],
      "2.4": ["food_web"],
      "3.1": ["ray_diagram"],
      "3.2": ["wave"],
    },
  },
  "Pre-Technical Studies": {
    7: {
      // Safety threats, including fires.
      "1.2": ["sign_first_aid", "sign_high_voltage", "sign_no_smoking", "sign_wear_goggles", "fire_extinguisher"],
      // Types of lines, symbols and abbreviations.
      "2.1": ["line_types", "sym_diameter", "sym_centre_line", "sym_radius", "sym_perpendicular", "sym_square"],
      // Free-hand sketching: shading techniques.
      "2.2": ["shade_hatching", "shade_cross_hatching", "shade_stippling", "shade_blending"],
      // Computers, input, output and storage devices.
      "1.3": COMPUTER,
      "4.2": COMPUTER,
      "4.1": ["tape_measure", "steel_rule", "callipers", "electronic_balance", "stopwatch", "divider", "try_square", "marking_gauge", "dot_punch", "scriber", "marking_knife"],
    },
    8: {
      "1.1": ["fire_triangle", "fire_extinguisher", "sign_flammable", "sign_no_naked_flames", "sign_no_smoking"],
      "2.1": ["drawing_board", "set_squares", "compass", "protractor", "divider"],
      "2.2": ["dimension_parts", "dimensioning"],
      "2.3": ["plain_scale"],
      "4.1": ["hand_saw", "hacksaw", "tenon_saw", "coping_saw", "wood_chisel", "tin_snips"],
    },
    9: {
      "1.1": ["ladder"],
      "1.2": [...HAZARD_SIGNS, "sign_wear_goggles", "sign_first_aid"],
      "2.1": ["oblique"],
      "3.1": ["log_section"],
      "3.2": ["banana_peel", "plastic_bottle", "tin_can", "polythene_bag", "dry_leaves"],
      "4.1": ["bench_vice", "g_clamp", "pliers"],
      "4.2": ["claw_hammer", "ball_pein_hammer", "mallet", "screwdriver", "spanner"],
    },
  },
  // Outcomes that ask learners to locate, sketch or describe places on a map of Africa or Kenya.
  "Social Studies": {
    5: { "3.5": TRANSPORT, "1.2": ["map"], "1.3": ["map"], "1.4": ["map"], "1.5": ["map"], "2.2": ["map"], "3.2": ["map"], "3.3": ["map"], "3.4": ["map"] },
    6: { "1.1": ["map"], "1.2": ["map"], "1.3": ["map"], "1.4": ["map"], "1.5": ["map"], "2.1": ["map"], "2.2": ["map"], "3.1": ["map"], "3.2": ["map"], "3.3": ["map"], "3.4": ["map", ...TRANSPORT], "3.6": ["map"] },
    // 4.5 Weather: rain gauge, wind vane, windsock, weather station.
    7: { "2.2": ["map"], "2.3": ["map"], "4.2": ["map"], "4.3": ["map"], "4.4": ["solar_system", "earth_layers"], "4.5": ["rain_gauge", "wind_vane", "windsock", "stevenson_screen"], "5.1": ["map"] },
    8: { "3.1": ["map"], "3.2": ["map"], "3.3": ["map"], "4.1": ["contour_hill"], "4.2": ["map"], "4.3": ["map"], "4.4": ["map"] },
    9: { "3.1": ["hand_axe"], "4.1": ["contour_hill"], "4.2": ["normal_fault", "rift_valley"], "4.3": ["map"], "4.5": ["map"] },
  },
  // Grades 4-6, from the 2024 upper primary designs.
  // Grade 4 from a scheme of work.
  "Science and Technology": {
    4: {
      "1.1": ["plant_parts", "watering_can", "hand_lens"], "1.3": ["digestive_system"], "1.2": ["earthworm", "snail", "spider", "butterfly", "cow", "goat", "chicken", "rabbit", "fish", "bee", "bird", "monkey", "rat", "dog", "cat", "hand_lens"],
      "2.1": ["beam_balance", "electronic_balance", "beaker", "measuring_cylinder"],
      "2.2": ["banana_peel", "plastic_bottle", "tin_can", "polythene_bag", "dry_leaves", "compost_heap"], "2.3": ["water_tank", "jerrycan", "bottle_drip", "watering_can"],
      "3.1": ["spring_balance", "bar_magnet", "magnets_pair"], "3.2": ["candle", "lantern"], "3.3": ["charcoal_jiko", "sufuria", "candle", "thermometer"],
    },
    5: {
      "1.1": ["plant_parts", "hand_lens", "flower_section", "leaf_outside", "fern", "moss"], "1.2": ["frog", "lizard", "snake", "cow", "goat", "chicken", "rabbit", "fish", "bird", "monkey", "rat", "dog", "cat", "camel", "donkey"],
      "2.1": ["filtration", "filter_funnel", "beaker", "bar_magnet"], "2.2": ["filtration", "sufuria", "charcoal_jiko", "jerrycan", "water_tank"],
      "3.1": ["beaker"], "3.2": ["drum", "kayamba", "shaker", "fiddle", "descant_recorder", "horn"], "3.3": ["charcoal_jiko", "sufuria", "candle", "thermometer", "frying_pan"],
    },
    6: {
      "1.1": ["mushroom", "bread_mould", "hand_lens"],
      "1.2": ["millipede", "centipede", "tick", "spider", "snail", "earthworm", "butterfly", "bee"],
      "1.3": ["heart_section", "blood_vessels"],
      "3.1": ["light_straight", "plane_mirror"],
      "3.2": ["lever", "lever_second", "lever_third", "wheelbarrow"],
      "3.3": ["inclined_plane"],
      "2.1": ["change_of_state", "particles_solid", "particles_liquid", "particles_gas"],
      "2.2": ["candle_jar", "candle"],
    },
  },
  "Agriculture and Nutrition": {
    4: {
      "1.1": ["compost_heap"], "1.2": ["bottle_drip", "watering_can"], "1.3": ["charcoal_jiko", "lantern"], "1.4": ["scarecrow", "bird", "monkey", "rat"],
      "2.1": ["seedbed_flat", "rake", "jembe", "fork_jembe", "watering_can"], "2.2": ["rabbit_hutch", "poultry_fold", ...FARM_ANIMALS], "2.3": [...FOODS],
      "2.4": ["sufuria", "frying_pan", "charcoal_jiko", "egg"], "3.1": ["basin", "person_washing_hands", "person_brushing_teeth"], "3.2": ["basin", "person_sweeping"], "3.3": ["basin", "clothesline"],
      "4.1": ["needle_thread", "stitch_tacking_even", "stitch_tacking_uneven", "stitch_running"],
    },
    5: {
      "1.1": ["compost_heap"], "1.2": ["bottle_drip", "watering_can", "roof_catchment"], "1.3": ["scarecrow", "bird", "monkey", "rat"],
      "2.1": ["nursery_bed", "jembe", "rake", "watering_can", "kale", "cabbage", "tomato", "carrot"], "2.2": ["rabbit_hutch", "poultry_fold", ...FARM_ANIMALS, "bee", "fish", ...PETS],
      "2.3": ["granary", "sun_dryer", "maize_cob", "beans"], "2.4": [...FOODS, "avocado"],
      "2.5": ["frying_pan", "sufuria", "charcoal_jiko"], "3.1": ["person_washing_hands", "person_brushing_teeth"], "3.2": ["basin", "person_sweeping"], "3.3": ["basin", "clothesline"],
      "4.1": ["needle_thread", "stitch_running", "stitch_back", "stitch_tacking_even"], "4.2": ["tyre_garden", "sack_garden", "suspended_garden"],
    },
    6: {
      "1.1": ["terraces", "retention_ditch"], "1.2": ["seedbed_raised", "seedbed_sunken", "seedbed_flat"], "1.3": ["scarecrow", "bird", "monkey", "rat"],
      "2.1": ["rabbit_hutch", "rabbit", "chicken"], "2.2": ["sun_dryer", "mango", "banana", "tomato", "kale"], "3.1": ["person_washing_hands", "person_brushing_teeth"], "2.3": ["sufuria", "charcoal_jiko"], "3.2": ["basin", "clothesline"],
      "4.1": ["crochet_hook"], "4.2": ["moist_bed_garden"],
    },
  },
  // Grades 1-3, from the 2024 lower primary designs.
  "Environmental Activities": {
    1: {
      "1.1": ["basin", "person_washing_hands", "person_brushing_teeth"], "1.2": ["basin", "person_sweeping"], "1.3": [...FOODS],
      "1.4": ["sign_stop", "sign_crossing", "zebra_crossing"], "1.5": [...FRUITS_VEG, "egg", "milk", "bread"], "2.1": [...WEATHER],
      "3.1": ["water_tank", "jerrycan", "clay_pot"], "3.2": ["plant_parts"], "3.3": [...FARM_ANIMALS, ...PETS, "bird", "fish", "bee"],
    },
    2: {
      "1.1": ["basin", "person_sweeping"], "1.2": [...FOODS], "1.4": ["kenya_flag"], "1.6": [...FRUITS_VEG, "egg", "milk", "bread"],
      "2.1": [...WEATHER], "2.3": ["candle", "lantern", "weather_sunny"],
      "3.1": ["water_tank", "jerrycan", "clay_pot"], "3.2": ["watering_can", "plant_parts"], "3.3": [...FARM_ANIMALS, ...PETS, "egg", "milk", "meat"],
    },
    3: {
      "1.3": [...FOODS, ...FRUITS_VEG], "1.4": ["sign_stop", "sign_crossing", "zebra_crossing"], "2.1": [...WEATHER],
      "2.3": ["charcoal_jiko", "candle", "lantern", "weather_sunny"], "3.1": ["water_tank", "jerrycan", "clay_pot"],
      "3.2": ["plant_parts", "watering_can", ...FRUITS_VEG, "sweet_potato", "beans"], "3.3": [...FARM_ANIMALS, ...PETS, "bird", "fish", "bee", "monkey", "rat"],
    },
  },
  "Creative Activities": {
    1: {
      "1.1": ["drum", "shaker", "kayamba"], "1.2": [...LINES], "1.3": ["drum"], "2.1": ["person_stretching", "person_standing"], "2.2": ["person_jumping"],
      "2.4": ["person_throwing", "person_catching"], "2.5": ["person_log_roll", "person_t_balance"], "2.7": ["drum", "shaker", "kayamba"],
    },
    2: {
      "1.1": [...SHAPES], "1.2": ["drum", "shaker"], "1.3": [...SHAPES], "2.1": ["person_turning"], "2.3": ["person_hopping"], "2.4": ["person_kicking"],
      "2.5": ["horn"], "2.6": ["person_swan_balance", "person_log_roll", "person_t_balance"],
    },
    3: {
      "1.1": ["fiddle"], "1.2": ["drum", "shaker"], "2.1": ["person_pushing", "person_pulling"], "2.3": ["person_skipping", "person_hopping"],
      "2.4": ["person_dribbling"], "2.5": ["fiddle"], "2.6": ["person_forward_roll", "person_v_balance"], "3.1": ["kenya_flag"],
    },
  },
  // Junior school: notes, rests, staffs and the keyboard for music; the sports poses already drawn.
  "Creative Arts and Sports": {
    7: {
      "1.2": ["staff_treble", ...NOTES, ...RESTS],
      "2.1": ["colour_wheel"],
      "2.2": [...NOTES, ...RESTS],
      "2.3": ["javelin"],
      "2.4": ["staff_treble", ...NOTES],
      "2.5": ["person_chest_pass", "person_dribbling", "person_throwing", "person_catching"],
      "2.6": ["staff_treble", "descant_recorder", ...NOTES],
      "2.8": ["football_pitch", "person_kicking", "person_dribbling", "person_goalkeeping"],
      "2.11.1": ["person_front_crawl"],
    },
    8: {
      "1.2": ["staff_bass", "staff_treble", "piano_keyboard"],
      "2.1": ["colour_wheel"],
      "2.2": [...NOTES, ...RESTS],
      "2.3": ["person_sprint_start", "person_sprinting"],
      "2.4": ["staff_treble", ...NOTES],
      "2.5": ["netball_court", "person_chest_pass", "person_shooting"],
      "2.7": ["staff_treble", "descant_recorder"],
      "2.9": ["volleyball", "person_underarm_serve", "person_dig_pass"],
      "2.12.1": ["person_breaststroke"],
    },
    9: {
      "2.1": ["colour_wheel"],
      "2.2": [...NOTES, ...DOTTED, ...RESTS],
      "2.3": ["person_long_jump", "person_sprinting"],
      "2.4": ["staff_treble", ...NOTES, ...DOTTED],
      "2.7": ["staff_treble", "descant_recorder"],
      "2.5": ["rugby_ball"],
      "2.9": ["basketball", "person_chest_pass", "person_dribbling"],
    },
  },
  "Creative Arts": {
    4: {
      "1.1": ["drum", "shaker", "kayamba"], "1.2": ["person_chest_pass", "person_shooting"], "2.1": ["kenya_flag", "person_sprint_start", "person_sprinting"],
      "2.2": ["drum", "person_crab_balance", "person_side_roll"], "2.3": ["descant_recorder"], "2.4": ["person_front_crawl"],
    },
    5: {
      "1.1": ["horn"], "1.2": ["person_kicking", "person_goalkeeping", "person_dribbling"], "1.5": ["rounders_bat", "person_batting"],
      "2.1": ["relay_baton", "person_baton_exchange", "person_sprinting"], "2.3": ["person_front_crawl"], "2.5": ["descant_recorder"],
    },
    6: {
      "1.1": ["fiddle"], "1.2": ["person_underarm_serve", "person_dig_pass"], "1.3": ["drum", "shaker"], "1.4": ["person_forward_roll", "person_cartwheel"],
      "2.1": ["person_long_jump", "person_high_jump"], "2.2": ["descant_recorder"], "2.3": ["person_breaststroke"], "2.4": ["drum", "shaker", "kayamba", "fiddle", "horn"],
    },
  },
  Agriculture: {
    // Tools for tilth, planting, weeding and gardens; the structures each sub-strand builds or uses.
    7: {
      "1.2": ["retention_ditch", "zai_pit"],
      "2.1": ["jembe", "fork_jembe", "rake", "spade"],
      "1.4": ["stem_cutting", "watering_can"],
      "2.2": ["jembe", "panga", "thinning", "gapping", "earthing_up"],
      "2.3": ["egg_structure", "beehive", "bee"],
      "4.1": ["knit_stitch", "purl_stitch"],
      "3.1": ["poultry_feeder", "poultry_waterer"],
      "4.2": ["suspended_garden"],
    },
    8: {
      "1.1": ["terraces"],
      "1.2": ["roof_catchment"],
      "2.1": ["jembe", "fork_jembe", "rake", "spade", "watering_can", "sack_garden"],
      "2.2": ["poultry_fold", "poultry_feeder", "poultry_waterer"],
      "2.3": ["aphid", "caterpillar", "cutworm"],
      "4.1": ["plain_seam", "french_seam", "needle_thread"],
      "4.2": ["poultry_waterer"],
    },
    9: {
      "1.1": ["box_baler"],
      "2.2": ["granary"],
      "4.1": ["secateurs", "whip_tongue_graft", "cleft_graft"],
      "4.2": ["sun_dryer"],
    },
  },
};

// The drawn pictures (pages 29 to 37) for Social Studies, home science and Creative Arts,
// added on top of the links above.
const COMMUNICATION = ["drum_message", "smoke_signal", "messenger_running", "horn_blowing", "envelope_stamp", "post_office", "radio_set", "television", "smartphone", "computer_email", "newspaper", "village_meeting"];
const PHYSICAL = ["snowy_mountain", "hill", "valley", "plain", "lake_boat", "river_bridge", "sea_coast", "island", "desert_dunes", "swamp", "volcano", "waterfall"];
const CULTURE = ["grass_hut", "granary_stilts", "three_legged_stool", "calabash", "beaded_necklace", "shield_spear", "grandmother_story", "elders_meeting", "herbalist", "dancer_leg_rattles", "girl_dancer_beads"];
const HERITAGE = ["museum", "statue_square", "cave_paintings"];
const RIGHTS = ["walking_to_school", "clinic_injection", "inclusive_class"];
const PEACE = ["children_make_peace", "elder_mediating"];
const VOTING = ["school_voting", "school_captain", "voting_queue"];
const SERVICE = ["cleaning_market", "planting_seedlings", "rubbish_bin"];
const CONSERVE = ["thick_forest", "planting_seedlings", "hillside_terraces", "roof_water_tank", "rubbish_bin", "cutting_tree"];
const MONEY_ALL = ["coin_1", "coin_5", "coin_10", "coin_20", "money_50", "money_100", "money_200", "money_500", "money_1000"];
const DANCE = ["dancer_leg_rattles", "girl_dancer_beads", "kayamba_rattle", "gourd_shaker", "beaded_necklace"];
const METALS = ["iron_nails", "copper_wire", "aluminium_sufuria", "steel_rods"];
const NON_METALS = ["plastic_chair", "rubber_tyre", "glass_bottle", "wooden_planks"];
const EXTRA = {
  "Social Studies": {
    4: { "1.3": PHYSICAL, "1.4": ["hot_sunny_day", "cold_day_sweater", "floods", "strong_wind", "traffic_lights", "children_crossing_sign", "child_looking_both_ways"], "1.5": HERITAGE,
      "2.1": ["paying_shop", "cleaning_market", "milking_cow", "tailor_sewing"], "3.1": CULTURE, "3.2": ["walking_to_school", "inclusive_class", "school_captain", "raising_flag"],
      "4.1": ["fishermen_net", "miner_quarry", "safari_van", "tea_picking", "milking_cow", "beehive_tree", "basket_weaving", "potter_pot", "blacksmith", "tailor_sewing"],
      "4.2": ["basket_weaving", "potter_pot", "blacksmith", "factory_chimney", "jua_kali", "tailor_sewing"], "4.3": ["basket_weaving", "tailor_sewing", "beehive_tree", "paying_shop"],
      "5.1": ["cleaning_market", "raising_flag", ...PEACE], "5.2": PEACE, "5.3": RIGHTS, "5.4": VOTING, "5.5": VOTING, "5.6": ["elders_meeting", "village_meeting", "elder_mediating"], "5.7": ["government_office", "voting_queue"] },
    5: { "1.3": PHYSICAL, "1.4": ["floods", "strong_wind", "hot_sunny_day"], "1.5": HERITAGE, "3.1": ["thick_forest", "clean_river", "game_park", "solar_roof", "wind_turbines", "miner_quarry", "fishermen_net", ...CONSERVE],
      "3.2": ["miner_quarry"], "3.3": ["fishermen_net"], "3.4": ["safari_van", "game_park"], "3.6": COMMUNICATION, "4.2": ["elders_meeting"],
      "4.3": ["raising_flag", "cleaning_market"], "4.4": ["raising_flag"], "4.5": RIGHTS, "4.6": ["voting_queue", "school_voting"], "4.7": ["government_office"] },
    6: { "1.2": PHYSICAL, "1.4": ["thick_forest", "planting_seedlings", "cutting_tree"], "1.5": HERITAGE, "2.3": CULTURE, "3.2": ["fishermen_net"], "3.3": ["safari_van", "game_park"],
      "3.5": COMMUNICATION, "3.6": ["miner_quarry"], "4.1": ["elders_meeting"], "4.3": ["raising_flag", "cleaning_market"], "4.4": RIGHTS, "4.5": PEACE, "4.6": ["government_office", "clinic_injection", "walking_to_school"] },
    7: { "2.4": ["barter_trade", "paying_shop", ...MONEY_ALL], "2.6": PEACE, "3.1": SERVICE, "4.1": ["cave_paintings", "grandmother_story", "museum", "interviewing_elder", "newspaper"],
      "4.6": ["interviewing_elder"], "5.3": RIGHTS },
    8: { "2.1": SERVICE, "3.6": PEACE, "4.3": ["thick_forest", "planting_seedlings", "cutting_tree"], "4.4": HERITAGE, "5.2": RIGHTS },
    9: { "2.1": SERVICE, "3.2": ["herbalist", "grandmother_story", "elders_meeting", "granary_stilts"], "3.5": PEACE, "4.4": CONSERVE, "4.5": ["museum", "cave_paintings"],
      "5.2": ["voting_queue"], "5.3": RIGHTS, "5.4": ["dancer_leg_rattles", "girl_dancer_beads", "beaded_necklace"] },
  },
  "Pre-Technical Studies": {
    7: { "2.3": ["laptop", "projector", "video_call", "smartphone", "computer_email"], "3.1": [...METALS, ...NON_METALS, "clay_bricks", "concrete_block"], "3.2": METALS, "3.3": NON_METALS,
      "5.1": ["retail_shop", "jua_kali", "tailor_sewing"], "5.2": ["jua_kali", "factory_chimney", "tailor_sewing"], "5.3": ["bank_atm", "mobile_money", "tin_piggy_bank"] },
    8: { "1.2": ["screen_padlock"], "2.4": ["screen_code_blocks"], "3.1": ["concrete_block", "plywood"], "3.2": ["clay_bricks", "roof_tiles", "potter_pot"], "4.2": ["laptop"],
      "5.1": ["trader_records"], "5.2": ["trader_records", "mobile_money", "bank_atm"], "5.3": ["bread_poster", "retail_shop"], "5.4": ["wholesale_store", "retail_shop", "delivery_van"] },
    9: { "2.2": ["screen_code_blocks"], "5.1": ["bank_atm", "mobile_money"], "5.2": ["government_office"], "5.3": ["trader_records"] },
  },
  "Integrated Science": { 7: { "3.1": ["male_reproductive", "female_reproductive"] }, 8: { "1.1": ["atom"], "2.3": ["female_reproductive"] } },
  Agriculture: {
    7: { "1.3": ["drying_vegetables", "steaming_pot"], "2.4": ["grilling_meat", "roasting_maize", "steaming_pot"], "3.2": ["sorting_clothes", "washing_clothes", "clothes_line", "ironing_shirt"],
      "4.3": ["drying_vegetables", "frying_chips"] },
    8: { "2.4": ["drying_fish"], "2.5": ["boiling_milk", "drying_fish"], "2.6": ["steaming_pot"], "3.1": ["wiping_table"] },
    9: { "3.2": ["washing_clothes", "clothes_line", "ironing_shirt", "boiling_milk"], "4.2": ["drying_vegetables"] },
  },
  "Creative Arts": {
    4: { "1.4": ["clay_slab"], "2.5": ["girl_dancer_beads", "dancer_leg_rattles"], "3.1": ["art_gallery"] },
    5: { "1.3": ["calligraphy"], "1.4": ["calligraphy"], "2.2": ["glove_puppet", "puppet_booth"], "2.3": ["mosaic"], "2.4": DANCE, "3.1": ["art_gallery"] },
    6: { "1.1": ["nyatiti", "one_string_fiddle"], "1.5": ["calligraphy"], "2.4": ["nyatiti", "one_string_fiddle", "kayamba_rattle", "gourd_shaker"], "3.1": ["art_gallery", "mosaic"] },
  },
  "Creative Arts and Sports": {
    7: { "2.9": ["girl_dancer_beads", "dancer_leg_rattles"], "2.10": ["beaded_necklace"], "3.1": ["art_gallery"] },
    8: { "2.10": DANCE, "3.1": ["art_gallery"] },
    9: { "2.3": ["mosaic"], "2.10": ["potter_pot", "basket_weaving"] },
  },
};
// Pages 40 to 44: junior school farm, home and crafts.
const MORE = {
  // Compass, sketch maps and population pyramids, drawn from data.
  "Social Studies": {
    4: { "1.1": ["compass_rose", "sketch_map"], "1.2": ["map", "compass_rose"] },
    5: { "1.1": ["sketch_map", "compass_rose"], "2.1": ["map"] },
    6: { "4.2": ["map"] },
    7: { "4.3": ["sketch_map", "compass_rose"], "4.6": ["sketch_map"] },
    8: { "3.4": ["pyramid"], "4.1": ["sketch_map"] },
    9: { "3.4": ["pyramid"] },
  },
  Agriculture: {
    7: { "1.1": ["soil_pollution"], "3.1": ["cowshed", "hen_house", "rabbit_house", "pigsty"], "4.4": ["homemade_soap"] },
    8: { "2.3": ["aphids_leaf", "hand_sprayer"], "4.3": ["smartphone", "computer_email"] },
    9: { "2.2": ["weevils_maize"], "1.1": ["hay_bales"], "1.2": ["leftover_food"], "1.3": ["integrated_farm"], "2.1": ["compost_layers", "mulched_bed"], "2.3": ["chapati_pan", "mandazi", "rolling_dough"], "3.1": ["cleaning_latrine", "covered_rubbish_pit"] },
  },
  "Creative Arts and Sports": {
    7: { "2.7": ["storyteller", "flip_book"], "2.11.2": ["rope_game"] },
    8: { "2.6": ["tie_dye_cloth", "stencil_printing"], "2.11": ["sisal_basket"], "2.12.2": ["tagging_game"] },
    9: { "2.6": ["photo_upwards"], "2.8": ["stage_play"], "2.10": ["coil_pot", "frame_loom"], "2.11.2": ["bao_game"] },
  },
  "Science and Technology": { 6: { "1.2": ["housefly_whole", "mosquito_whole", "cockroach_whole"] } },
  "Agriculture and Nutrition": { 4: { "3.2": ["cockroach_whole", "housefly_whole"] } },
};
// Pages 49 and 51: vegetation, weather and history for Social Studies.
const VEG = ["rainforest", "savanna", "desert_oasis", "semi_desert", "mangrove_swamp", "mountain_vegetation", "bamboo_forest"];
const RAIN = ["relief_rainfall", "convectional_rainfall"], INSTR = ["max_min_thermometer", "sunshine_recorder", "wet_dry_bulb"];
const EARLY = ["stone_tools", "making_fire", "cave_painting", "early_hunters"], OLD_MONEY = ["barter_goat_grain", "cowrie_shells", "salt_bars_rings"];
const HISTORY = {
  "Social Studies": {
    4: { "1.5": ["fort_jesus", "gedi_ruins"], "4.2": ["barter_goat_grain"] },
    5: { "1.4": [...RAIN, ...INSTR], "1.5": ["fort_jesus", "gedi_ruins"] },
    6: { "1.3": ["rainforest", "savanna", "desert_oasis", "semi_desert", ...RAIN], "1.4": VEG, "1.5": ["fort_jesus", "gedi_ruins"] },
    7: { "2.2": ["egypt_pyramids", "shaduf"], "2.4": OLD_MONEY, "4.2": ["shaduf"], "4.5": [...INSTR, ...RAIN] },
    8: { "3.1": EARLY, "3.2": ["egypt_pyramids", "shaduf"], "4.2": [...RAIN, ...INSTR], "4.3": VEG, "4.4": ["fort_jesus", "gedi_ruins", "great_zimbabwe", "egypt_pyramids"] },
    9: { "3.1": EARLY, "4.5": ["fort_jesus", "great_zimbabwe", "egypt_pyramids"] },
  },
};
// Pages 45 to 47: athletics, gymnastics, ball games and swimming.
const SWIM = ["front_crawl", "standing_dive", "crouch_dive", "treading_water"];
const NETBALL_PASSES = ["pass_chest", "pass_bounce", "pass_overhead", "pass_shoulder", "pass_one_hand", "pass_lob", "pass_sling", "pass_flick", "pass_push", "pass_short", "pass_long", "pass_intercept"];
const SPORTS = {
  "Creative Arts and Sports": {
    7: { "2.5": ["handball_jump_shot", "handball_pass"], "2.8": ["stop_ball_sole"], "2.11.1": [...SWIM] },
    8: { "2.3": ["middle_distance_race"], "2.5": ["netball_chest_pass", "netball_pivot", ...NETBALL_PASSES], "2.9": ["overarm_serve"], "2.12.1": ["breaststroke", ...SWIM] },
    9: { "2.3": ["triple_jump"], "2.5": ["rugby_place_kick", "rugby_pass"], "2.9": ["basketball_dribble", "basketball_bounce_pass"], "2.11.1": ["backstroke", "butterfly_stroke", ...SWIM] },
  },
  "Creative Arts": {
    4: { "1.2": ["netball_chest_pass", "netball_pivot", ...NETBALL_PASSES], "2.4": ["treading_water"] },
    5: { "1.2": ["stop_ball_sole", "football_kick"], "2.3": ["standing_dive", "treading_water"] },
    6: { "2.3": ["crouch_dive", "standing_dive"] },
  },
};
// Old plain drawing → its newer drawn twin. Wherever the old one is linked, the new one is offered too.
const TWINS = { chicken: "hen", rabbit: "rabbit_whole", bird: "weaver_bird", monkey: "monkey_whole", rat: "rat_whole", cow: "dairy_cow", goat: "goat_whole", fish: "tilapia",
  bee: "honey_bee", earthworm: "earthworm_whole", snail: "snail_whole", frog: "frog_whole", spider: "spider_whole", butterfly: "butterfly_whole", millipede: "millipede_whole",
  centipede: "centipede_whole", tick: "tick_whole", lizard: "lizard_whole", snake: "snake_whole", charcoal_jiko: "jiko_whole", jembe: "jembe_whole",
  rake: "rake_whole", wheelbarrow: "wheelbarrow_whole", scarecrow: "scarecrow_field", nursery_bed: "nursery_seedlings", sack_garden: "sack_vegetables",
  tyre_garden: "tyre_vegetables", bottle_drip: "bottle_drip_plant", suspended_garden: "hanging_garden", compost_heap: "compost_layers", hay: "hay_bales",
  spade: ["spade_whole", "shovel", "garden_fork"], secateurs: "secateurs_whole", claw_hammer: "hammer_whole", screwdriver: "screwdriver_whole", pliers: "pliers_whole",
  hand_saw: "saw_whole", panga: "sickle", fork_jembe: ["fork_jembe_whole", "pitchfork"], watering_can: ["watering_can_whole", "hose"],
  person_sprint_start: "crouch_start", person_sprinting: "sprinting", person_baton_exchange: "baton_exchange", person_long_jump: "long_jump",
  person_high_jump: "high_jump_scissors", person_crab_balance: "crab_balance", person_side_roll: "side_roll", person_forward_roll: "forward_roll",
  person_cartwheel: "cartwheel", person_shooting: "netball_shooting", person_kicking: "football_kick", person_goalkeeping: "goalkeeper_save",
  person_batting: "rounders_batting", person_underarm_serve: "underarm_serve", person_dig_pass: "dig_pass", person_front_crawl: "front_crawl",
  person_breaststroke: "breaststroke", person_stretching: "warm_up_stretch", javelin: "javelin_throw" };
for (const extra of [EXTRA, MORE, SPORTS, HISTORY]) for (const [area, grades] of Object.entries(extra))
  for (const [g, codes] of Object.entries(grades))
    for (const [code, ids] of Object.entries(codes)) {
      const at = ((PICTURE_LINKS[area] ??= {})[g] ??= {});
      at[code] = [...new Set([...(at[code] || []), ...ids])];
    }
for (const grades of Object.values(PICTURE_LINKS))
  for (const codes of Object.values(grades))
    for (const [code, ids] of Object.entries(codes)) codes[code] = [...new Set(ids.flatMap((id) => [id, ...[TWINS[id] || []].flat()]))];

const codeOf = (subStrand) => String(subStrand || "").match(/^(\d+(?:\.\d+)+)\s/)?.[1];

// The linked pictures and figure types for the chosen topics, or null if any topic has no design.
export function linkedFigures(area, topics, hasDesign) {
  if (!topics?.length || !topics.every((t) => hasDesign(area, t.grade))) return null;
  const ids = new Set();
  for (const t of topics) for (const x of PICTURE_LINKS[area]?.[t.grade]?.[codeOf(t.subStrand)] || []) ids.add(x);
  const all = [...ids];
  return { pictures: all.filter((x) => !LINKED_TYPES.includes(x)), types: all.filter((x) => LINKED_TYPES.includes(x)) };
}

// The sub-strands a picture or figure type is linked to, for the gallery.
export function linksFor(id) {
  const out = [];
  for (const [area, grades] of Object.entries(PICTURE_LINKS))
    for (const [g, codes] of Object.entries(grades))
      for (const [code, ids] of Object.entries(codes)) if (ids.includes(id)) out.push(`${area === "Integrated Science" ? "Science" : area === "Pre-Technical Studies" ? "Pre-Tech" : area} ${g} · ${code}`);
  return out;
}
