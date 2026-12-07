import { world, system, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

const TOOL_ID = "structureplacement:builder_tool";
const BUILDINGS = [
  { id: "cottage", title: "Medieval Cottage", description: "A cozy timber-framed house with a chimney." },
  { id: "manor", title: "Stone Manor House", description: "A larger two-story home with a courtyard entrance." },
  { id: "watchtower", title: "Watchtower", description: "A fortified tower with a lookout platform." }
];

world.afterEvents.playerSpawn.subscribe((event) => {
  if (!event.initialSpawn) return;
  system.run(() => {
    const inventory = event.player.getComponent("minecraft:inventory")?.container;
    if (!inventory) return;
    for (let slot = 0; slot < inventory.size; slot++) if (inventory.getItem(slot)?.typeId === TOOL_ID) return;
    inventory.addItem(new ItemStack(TOOL_ID, 1));
    event.player.sendMessage("§6Medieval Builder's Tool§r added to your inventory. Use it on a block to choose a structure.");
  });
});

world.afterEvents.itemUseOn.subscribe((event) => {
  if (event.itemStack.typeId !== TOOL_ID) return;
  system.run(() => openBuilderMenu(event.source, event.block.location));
});

async function openBuilderMenu(player, target) {
  const form = new ActionFormData().title("Medieval Structure Placer").body(`Build location: ${target.x}, ${target.y + 1}, ${target.z}\nChoose a structure to place on top of the selected block.`);
  for (const building of BUILDINGS) form.button(`${building.title}\n§7${building.description}`);
  form.button("Cancel");
  const result = await form.show(player);
  if (result.canceled || result.selection === undefined || result.selection >= BUILDINGS.length) return;
  const building = BUILDINGS[result.selection];
  const origin = { x: target.x, y: target.y + 1, z: target.z };
  system.run(() => {
    try {
      buildStructure(player.dimension, origin, building.id);
      player.sendMessage(`§a${building.title} built at ${origin.x}, ${origin.y}, ${origin.z}.`);
    } catch (error) {
      player.sendMessage("§cThe structure could not be placed here. Choose a loaded, flat location.");
    }
  });
}

function setBlock(dimension, x, y, z, typeId) { dimension.getBlock({ x, y, z })?.setType(typeId); }
function fill(d, o, minX, minY, minZ, maxX, maxY, maxZ, typeId) { for (let x = minX; x <= maxX; x++) for (let y = minY; y <= maxY; y++) for (let z = minZ; z <= maxZ; z++) setBlock(d, o.x + x, o.y + y, o.z + z, typeId); }
function wall(d, o, minX, minY, minZ, maxX, maxY, maxZ, typeId) { fill(d,o,minX,minY,minZ,maxX,maxY,minZ,typeId); fill(d,o,minX,minY,maxZ,maxX,maxY,maxZ,typeId); fill(d,o,minX,minY,minZ,minX,maxY,maxZ,typeId); fill(d,o,maxX,minY,minZ,maxX,maxY,maxZ,typeId); }
function roof(d, o, minX, minY, minZ, maxX, maxY, maxZ) { for (let layer=0; layer<=2; layer++) fill(d,o,minX+layer,minY+layer,minZ,maxX-layer,maxY+layer,maxZ,"minecraft:dark_oak_stairs"); }
function buildStructure(d,o,id) { if (id === "cottage") buildCottage(d,o); if (id === "manor") buildManor(d,o); if (id === "watchtower") buildWatchtower(d,o); }
function buildCottage(d,o) { fill(d,o,-1,0,-1,9,0,7,"minecraft:cobblestone"); wall(d,o,0,1,0,8,5,6,"minecraft:oak_planks"); fill(d,o,1,1,-1,2,3,-1,"minecraft:oak_log"); fill(d,o,6,1,-1,7,3,-1,"minecraft:oak_log"); fill(d,o,1,1,6,2,3,6,"minecraft:oak_log"); fill(d,o,6,1,6,7,3,6,"minecraft:oak_log"); fill(d,o,3,1,0,4,3,0,"minecraft:glass_pane"); fill(d,o,3,1,6,4,2,6,"minecraft:glass_pane"); fill(d,o,3,1,-1,4,3,-1,"minecraft:air"); fill(d,o,3,1,-1,4,2,-1,"minecraft:dark_oak_door"); roof(d,o,-1,6,-1,9,6,7); fill(d,o,5,5,2,6,7,3,"minecraft:bricks"); fill(d,o,5,8,2,6,8,3,"minecraft:campfire"); }
function buildManor(d,o) { fill(d,o,-1,0,-1,11,0,9,"minecraft:stone_bricks"); wall(d,o,0,1,0,10,7,8,"minecraft:stone_bricks"); fill(d,o,1,1,1,9,6,7,"minecraft:oak_planks"); fill(d,o,2,2,0,3,4,0,"minecraft:glass_pane"); fill(d,o,7,2,0,8,4,0,"minecraft:glass_pane"); fill(d,o,4,1,0,6,3,0,"minecraft:air"); fill(d,o,4,1,-1,6,3,-1,"minecraft:spruce_door"); fill(d,o,1,1,8,9,1,8,"minecraft:dark_oak_fence"); roof(d,o,-1,8,-1,11,8,9); fill(d,o,8,5,2,9,9,3,"minecraft:bricks"); fill(d,o,8,10,2,9,10,3,"minecraft:campfire"); }
function buildWatchtower(d,o) { fill(d,o,-1,0,-1,6,0,6,"minecraft:stone_bricks"); wall(d,o,0,1,0,5,11,5,"minecraft:cobblestone"); fill(d,o,1,2,0,2,3,0,"minecraft:glass_pane"); fill(d,o,3,6,0,4,7,0,"minecraft:glass_pane"); fill(d,o,2,1,0,3,3,0,"minecraft:air"); fill(d,o,2,1,-1,3,3,-1,"minecraft:oak_door"); fill(d,o,-1,12,-1,6,12,6,"minecraft:oak_planks"); wall(d,o,-1,13,-1,6,14,6,"minecraft:dark_oak_fence"); for (const p of [[-1,13,-1],[6,13,-1],[-1,13,6],[6,13,6]]) fill(d,o,p[0],p[1],p[2],p[0],15,p[2],"minecraft:stone_bricks"); fill(d,o,0,15,0,5,15,5,"minecraft:dark_oak_planks"); fill(d,o,1,16,1,4,16,4,"minecraft:campfire"); }
