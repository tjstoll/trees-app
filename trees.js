import { jsonquery } from './node_modules/@jsonquerylang/jsonquery/lib/jsonquery.js'
import {LeafletMap, TileLayer, Marker, LayerGroup, LayersControl, DefaultIcon} from 'leaflet';

// ============================================================================
// Map
// ============================================================================
var vancouver_centre = [49.24267812753309, -123.11221738321005];
var map = new LeafletMap('map', {
  center: vancouver_centre,
  zoom: 12
  // layers: [tree_layer]
})
new TileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
	maxZoom: 19,
	attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

// ============================================================================
// Data
// ============================================================================
async function loadData(filename) {
  const resp = await fetch(`./data/${filename}.json`);
  const data = await resp.json();
  return data
}

const trees = await loadData("public-trees")
const all_trees = jsonquery(trees, "sort(.common_name) | groupBy(.common_name)")
const tree_names = jsonquery(all_trees, "keys()")
console.log(trees[0])

// ============================================================================
// Button
// ============================================================================
const list_area = document.getElementById("list")
const card = document.getElementById("card")
const btn_close_card = document.getElementById("btn-close-card")
btn_close_card.addEventListener("click", (e) => {
  list_area.style.display = "block"
  card.style.display = "none"
})

// ============================================================================
// Functions
// ============================================================================
const buildCard = function(tree_name) {
    card_content.innerHTML = ""

    const card_title = document.createElement('h2')
    card_title.innerText = tree_name
    card_content.appendChild(card_title)
}

// ============================================================================
// Make list of tree names
// ============================================================================
const tree_list = document.getElementById("tree-list")
const card_content = document.getElementById("card-content")
tree_names.forEach(tree_name => {
  // Build list of tree names and qauntity
  const row = document.createElement('tr')
  const name = document.createElement('td')
  const qty = document.createElement('td')
  name.innerHTML = `${tree_name}`
  qty.innerHTML = `${all_trees[tree_name].length}`
  row.appendChild(qty)
  row.appendChild(name)
  tree_list.appendChild(row)

  row.addEventListener("click", (e) => {
    // Close list area
    list_area.style.display = "none"
    card.style.display = "block"

    // Build Card
    buildCard(tree_name)

    // Create markers for all trees with this name
    const tree_markers = []
    const selected_trees = all_trees[tree_name]
    selected_trees.forEach(tree => {
      const tree_location = [tree['geo_point_2d']['lat'], tree['geo_point_2d']['lon']]
      const height = tree.height_m
      const diameter = tree.diameter_cm
      const marker = new Marker(tree_location, {icon: new DefaultIcon({color: 'green'})})
      marker.bindPopup(`<p>${tree_name}</p><p>Hieght: ${height}m</p><p>Diameter: ${diameter}cm</p>`)
      tree_markers.push(marker)
    });

    map.eachLayer((l) => {
      if (!(l instanceof TileLayer)) {
        map.removeLayer(l)
      }
    })

    const layer = new LayerGroup(tree_markers)
    map.addLayer(layer)
  })
})