// Which pictures and science diagrams fit each sub-strand, taken from the learning outcomes
// and the content named in the loaded designs. Keyed by learning area, grade and sub-strand code.
// A plain id is a library picture; "circuit", "atom", "ray_diagram", "wave" and "food_web" are figure types.
// When every chosen sub-strand has a design, the AI is offered only what is linked here.

export const LINKED_TYPES = ["circuit", "atom", "ray_diagram", "wave", "food_web", "dimensioning", "plain_scale", "oblique", "map"];

const HAZARD_SIGNS = ["sign_flammable", "sign_toxic", "sign_corrosive", "sign_explosive", "sign_radioactive", "sign_harmful", "sign_oxidising", "sign_carcinogenic"];
const HEATING = ["bunsen_burner", "tripod_gauze", "test_tube_holder", "heating_test_tube", "beaker", "thermometer"];

export const PICTURE_LINKS = {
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
      "2.1": ["light_microscope", "hand_lens"],
      // Demonstrating diffusion and osmosis.
      "2.2": ["diffusion", "osmosis_visking", "potato_osmometer", "beaker"],
      // Pressure in liquids increases with depth.
      "3.2": ["liquid_pressure"],
    },
    9: {
      "1.1": ["atom"],
      // Conditions for rusting.
      "1.2": ["rust_tap_water", "rust_oil", "rust_dry"],
      // Softening hard water: boiling, distillation.
      "1.3": ["distillation", "bunsen_burner", "tripod_gauze", "beaker", "conical_flask"],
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
      "1.2": [...HAZARD_SIGNS, "sign_wear_goggles", "sign_first_aid"],
      "2.1": ["oblique"],
      "4.1": ["bench_vice", "g_clamp", "pliers"],
      "4.2": ["claw_hammer", "ball_pein_hammer", "mallet", "screwdriver", "spanner"],
    },
  },
  // Outcomes that ask learners to locate, sketch or describe places on a map of Africa or Kenya.
  "Social Studies": {
    7: { "2.2": ["map"], "2.3": ["map"], "4.2": ["map"], "4.3": ["map"], "5.1": ["map"] },
    8: { "3.1": ["map"], "3.2": ["map"], "3.3": ["map"], "4.2": ["map"], "4.3": ["map"], "4.4": ["map"] },
    9: { "4.3": ["map"], "4.5": ["map"] },
  },
  Agriculture: {
    // Tools for tilth, planting, weeding and gardens; the structures each sub-strand builds or uses.
    7: {
      "1.2": ["retention_ditch", "zai_pit"],
      "2.1": ["jembe", "fork_jembe", "rake", "spade"],
      "2.2": ["jembe", "panga"],
      "3.1": ["poultry_feeder", "poultry_waterer"],
      "4.2": ["suspended_garden"],
    },
    8: {
      "1.1": ["terraces"],
      "1.2": ["roof_catchment"],
      "2.1": ["jembe", "fork_jembe", "rake", "spade", "watering_can", "sack_garden"],
      "2.2": ["poultry_fold", "poultry_feeder", "poultry_waterer"],
      "4.2": ["poultry_waterer"],
    },
    9: {
      "1.1": ["box_baler"],
      "2.2": ["granary"],
      "4.1": ["secateurs"],
      "4.2": ["sun_dryer"],
    },
  },
};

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
