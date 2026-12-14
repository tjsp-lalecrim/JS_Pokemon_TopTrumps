
export class PokemonCard {
    constructor(name, type, hp, attack, defense, specialAttack, specialDefense, speed) {
        this.name = name;
        // Dual-type cards take an array; the first type is the card's main type.
        this.types = [].concat(type);
        this.type = this.types[0];
        this.hp = hp;
        this.attack = attack;
        this.defense = defense;
        this.specialAttack = specialAttack;
        this.specialDefense = specialDefense;
        this.speed = speed;
    }
}
