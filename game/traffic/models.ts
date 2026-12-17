export const MODELS = [
    'amber_box_van', 'crimson_service_van', 'graphite_crossover', 'lagoon_fastback',
    'midnight_sport', 'saffron_pickup', 'turquoise_pickup', 'violet_sedan',
] as const;
const NPC_HITBOX = { halfWidth: 0.9, halfLength: 1.8 };

export const NPC_BODIES = MODELS.map(key => ({ key, ...NPC_HITBOX }));
