import { jsonquery } from './node_modules/@jsonquerylang/jsonquery/lib/jsonquery.js'
import {LeafletMap, TileLayer, Marker, LayerGroup, LayersControl, DefaultIcon, Polygon} from 'leaflet';
import * as Plot from "https://esm.sh/@observablehq/plot@0.6";

// ============================================================================
// Map
// ============================================================================
var vancouver_centre = [49.24267812753309, -123.11221738321005];
var map = new LeafletMap('map', {
  center: vancouver_centre,
  zoom: 12
})
new TileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
	maxZoom: 19,
	attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

const marker_layer_group = new LayerGroup()
marker_layer_group.addTo(map)
const polygon_layer_group = new LayerGroup()
polygon_layer_group.addTo(map)
const park_layer_group = new LayerGroup()
park_layer_group.addTo(map)

const remove_all_pins = function() {
  marker_layer_group.clearLayers()
}

const remove_all_polygons = function() {
  polygon_layer_group.clearLayers()
}

const remove_all_parks = function() {
  park_layer_group.clearLayers()
}

const buildMarkers = function(marker_list) {
  remove_all_pins()
  marker_list.forEach(marker_info => {
    const tree_location = [marker_info['geo_point_2d']['lat'], marker_info['geo_point_2d']['lon']]
    const marker = new Marker(tree_location, {icon: new DefaultIcon({color: 'green'})})
    const marker_content = `
      <table class="marker_table">
        <tr>
          <td><b>Common Name:</b></td>
          <td><a target="_blank" href="https://www.google.com/search?q=${marker_info.common_name.replace(' ', '+')}+tree">${marker_info.common_name}</a></td>
        </tr>
        <tr>
          <td><b>Species:</b></td>
          <td>${marker_info.species_name}</td>
        </tr>
        <tr>
          <td><b>Genus:</b></td>
          <td>${marker_info.genus_name}</td>
        </tr>
        <tr>
          <td><b>Height:</b></td>
          <td>${marker_info.height_m}m</td>
        </tr>
        <tr>
          <td><b>Diamter:</b></td>
          <td>${marker_info.diameter_cm}cm</td>
        </tr>
      </table>
    `
    marker.bindPopup(marker_content)
    marker_layer_group.addLayer(marker)
  });
}

// ============================================================================
// Data
// ============================================================================
async function loadData(filename) {
  const resp = await fetch(`./data/${filename}.json`);
  const data = await resp.json();
  return data
}

// Trees
const trees = await loadData("public-trees")
const neighbourhoods = jsonquery(trees, "sort(.local_area) | groupBy(.local_area)")
const neighbourhoods_list = jsonquery(neighbourhoods, "keys()")
neighbourhoods_list.pop() // remove null

// Local area boundaries
const local_area_boundaries = await loadData("local-area-boundary")

const buildQuery = function(keyword, list_by, selected_neighbourhood) {
  const neighbourhood_query = selected_neighbourhood != "All_Neighbourhoods" ? `filter(.local_area == "${selected_neighbourhood}") | ` : ""
  const word_query = keyword != "" ? `filter(regex(.${list_by}, "${keyword.replace(' ', '|')}", "i")) | ` : ""
  const query = `${neighbourhood_query}${word_query}sort(.${list_by}) | groupBy(.${list_by})`
  return query
}

// ============================================================================
// Build list of trees
// ============================================================================
const build_tree_list = function(tree_list) {
  const tree_list_table_div = document.getElementById("tree_list_table")
  tree_list_table_div.innerHTML = ""

  const tree_names = jsonquery(tree_list, "keys()")
  tree_names.pop() // remove null
  var id = 1;
  tree_names.forEach(tree_name => {
    const number = document.createElement("th")
    number.setAttribute("scope", "row")
    number.innerText = id
    id++

    const count = document.createElement("td")
    const trees_with_name = tree_list[tree_name]
    count.innerText = trees_with_name.length

    const name = document.createElement("td")
    name.innerText = tree_name

    const row =  document.createElement("tr")
    row.appendChild(number)
    row.appendChild(count)
    row.appendChild(name)
    tree_list_table_div.appendChild(row)

    row.addEventListener("click", e => {
      buildMarkers(trees_with_name)
    })
  });
}

// ============================================================================
// Search
// ============================================================================
const handleSearch = function(e) {
  if (e) {
    e.preventDefault()
  }

  const keyword = document.querySelector("input[name='keyword']").value
  const list_by = document.querySelector("input[name='list_by']:checked")?.value
  const selected_neighbourhood = document.querySelector("input[name='neighbourhood_list']:checked")?.value

  const list_by_header = document.getElementById("list_by_header")
  list_by_header.innerText = list_by.split('_').join(' ')

  const query = buildQuery(keyword, list_by, selected_neighbourhood)
  const tree_list = jsonquery(trees, query)

  build_tree_list(tree_list)
}
const apply_search_btn = document.getElementById("apply-search-btn")
apply_search_btn.addEventListener("click", handleSearch)

handleSearch(null)

// // ============================================================================
// // Stats
// // ============================================================================

// // Stats wishlist:

// const buildStats = function() {
//   // Total number of trees
//   const number_of_trees_div = document.getElementById("number-of-trees")
//   number_of_trees_div.innerText = new Intl.NumberFormat("en-US", {style: "decimal"}).format(trees.length)
  
//   // Number of Trees by neighbourhood
//   const trees_by_hood = Plot.plot({
//     y: {label: null},
//     x: {label: "Number of Trees"},
//     marginLeft: 150,
//     grid: true,
//     marks: [
//       Plot.frame(),
//       Plot.barX(
//         trees,
//         Plot.groupY(
//           {x: "count"}, 
//           {y: "local_area", fill: "green", sort: {y: "x", order: "descending"}})
//       )
//     ]
//   })
//   const neighbour_trees_plot_div = document.getElementById("neighbourhood-trees-plot")
//   neighbour_trees_plot_div.append(trees_by_hood)
//   // Most populous tree
//   // Top 3 trees by species
  
//   // Histogram of tree heights
//   const height_plot = Plot.plot({
//     y: {label: "Number of Trees"},
//     x: {label: "Height (m)"},
//     grid: true,
//     marks: [
//       Plot.frame(),
//       Plot.rectY(
//         trees,
//         Plot.binX(
//           {y: "count"},
//           {x: "height_m", thresholds: 30, fill: "green"}
//         )
//       ),
//       Plot.ruleY([0])
//     ]
//   })
//   const height_plot_div = document.getElementById("height-plot")
//   height_plot_div.append(height_plot)
// }

// buildStats()

// const open_stats_btn = document.getElementById("btn-open-stats")
// const stats_div = document.getElementById("stats")
// open_stats_btn.addEventListener("click", e => {
//   e.preventDefault()
//   stats_div.style.display = "flex"
// })

// const close_stats_btn = document.getElementById("btn-close-stats")
// close_stats_btn.addEventListener("click", e => {
//   e.preventDefault()
//   stats_div.style.display = "none"
// })

// // ============================================================================
// // Make list of neignourhoods
// // ============================================================================
// const local_area = document.getElementById("local_area")
// neighbourhoods_list.forEach(neighbourhood => {
//   const div = document.createElement("div")
//   const input = document.createElement("input")
//   const label = document.createElement("label")

//   input.type = "radio"
//   input.name = "local_area"
//   input.value = neighbourhood
//   input.id = neighbourhood.replace(" ", "-")

//   label.for = "local_area"
//   label.innerText = neighbourhood

//   div.appendChild(input)
//   div.appendChild(label)
//   local_area.appendChild(div)
// });

// // ============================================================================
// // Make list of parks
// // ============================================================================
// const park_names_search = document.getElementById("park_names")
// const park_names = jsonquery(parks, 'sort(.park_name) | map(.park_name)')
// park_names.pop() // remove null
// park_names.forEach(park => {
//   const div = document.createElement("div")
//   const input = document.createElement("input")
//   const label = document.createElement("label")

//   input.type = "radio"
//   input.name = "park_name"
//   input.value = park
//   input.id = park.replace(" ", "-")

//   label.for = "park_name"
//   label.innerText = park

//   div.appendChild(input)
//   div.appendChild(label)
//   park_names_search.appendChild(div)
// })

// // ============================================================================
// // Make list of tree names
// // ============================================================================

// const build_tree_list = function(list_by, selected_neighbourhood, word_search) {
//   const number_of_results_div = document.getElementById("number-of-results")
//   // Build header
//   const tree_list = document.getElementById("tree-list")
//   const header_row = document.createElement("tr")
//   const header_qty = document.createElement("th")
//   const header_name = document.createElement("th")

//   tree_list.innerHTML = "";
//   header_qty.innerText = "Quantity"
//   header_name.innerText = list_by
//   header_row.appendChild(header_qty)
//   header_row.appendChild(header_name)
//   tree_list.appendChild(header_row)

//   // Build query
//   const neighbourhood_query = selected_neighbourhood != "All" ? `filter(.local_area == "${selected_neighbourhood}") | ` : ""
//   const word_query = word_search != "" ? `filter(regex(.${list_by}, "${word_search.replace(' ', '|')}", "i")) | ` : ""
//   const query = `${neighbourhood_query}${word_query}sort(.${list_by}) | groupBy(.${list_by})`
//   // console.log(query)
//   const all_trees = jsonquery(trees, query)
//   const tree_names = jsonquery(all_trees, "keys()")
//   number_of_results_div.innerText = `Number of Results: ${tree_names.length}`

//   // Build list of tree names and qauntity
//   tree_names.forEach(tree_name => {
//     const number_of_trees = all_trees[tree_name].length
//     const limit_trees = number_of_trees > 1001
//     const row = document.createElement('tr')
//     const name = document.createElement('td')
//     const qty = document.createElement('td')
//     name.innerHTML = `${tree_name}`
//     qty.innerHTML = `${number_of_trees}`
//     qty.id = "quantity"
//     row.appendChild(qty)
//     row.appendChild(name)
//     tree_list.appendChild(row)

//     row.addEventListener("click", (e) => {
//       // Create markers for all trees with this name
//       const selected_trees = all_trees[tree_name].slice(0, limit_trees ? 1000 : number_of_trees)
//       remove_all_pins()
//       selected_trees.forEach(tree => {
//         const tree_location = [tree['geo_point_2d']['lat'], tree['geo_point_2d']['lon']]
//         const height = tree.height_m
//         const diameter = tree.diameter_cm
//         const marker = new Marker(tree_location, {icon: new DefaultIcon({color: 'green'})})
//         const marker_content = `
//           <table>
//             <tr>
//               <td><b>Common Name:</b></td>
//               <td><a target="_blank" href="https://www.google.com/search?q=${tree.common_name.replace(' ', '+')}+tree">${tree.common_name}</a></td>
//             </tr>
//             <tr>
//               <td><b>Species:</b></td>
//               <td>${tree.species_name}</td>
//             </tr>
//             <tr>
//               <td><b>Genus:</b></td>
//               <td>${tree.genus_name}</td>
//             </tr>
//             <tr>
//               <td><b>Height:</b></td>
//               <td>${height}m</td>
//             </tr>
//             <tr>
//               <td><b>Diamter:</b></td>
//               <td>${diameter}cm</td>
//             </tr>
//           </table>
//         `
//         marker.bindPopup(marker_content)
//         marker_layer_group.addLayer(marker)
//       });
//     })
//   })
// }

// // ============================================================================
// // submit form
// // ============================================================================
// var current_polygon;
// const handleSubmit = function(e) {
//   if (e) {
//     e.preventDefault()
//   }

//   close_search(null)
//   // console.log(marker_layer_group)
//   // console.log(polygon_layer_group)
//   const list_by = document.querySelector("input[name='name']:checked")?.value
//   const selected_neighbourhood = document.querySelector("input[name='local_area']:checked")?.value
//   const word_search = document.querySelector("input[name='word-search']").value

//   // Add neighbourhood polygon if requested
//   if (selected_neighbourhood != current_polygon) {
//     remove_all_polygons()
//     if (selected_neighbourhood != "All") {
//       current_polygon = selected_neighbourhood;
//       const area_polygon_coords = jsonquery(local_area_boundaries, `filter(.name == "${selected_neighbourhood}")`)[0].geom.geometry.coordinates[0]
//       area_polygon_coords.pop() // Remove last coordinate
//       // Reverse coordinates to be lat lon
//       const area_polygon_coords_latlon = area_polygon_coords.map(c => c.reverse())
//       const area_polygon = new Polygon(area_polygon_coords_latlon)
//       polygon_layer_group.addLayer(area_polygon)
//       // zoom the map to the polygon
//       map.fitBounds(area_polygon.getBounds());
//     } else {
//       current_polygon = null
//     }
//   }

//   remove_all_pins()
//   build_tree_list(list_by, selected_neighbourhood, word_search)

// }

// const submit = document.getElementById("submit")
// submit.addEventListener("click", handleSubmit)

// // ============================================================================
// // About
// // ============================================================================
// const about_div = document.getElementById("about")
// const open_about_btn = document.getElementById("btn-open-about")
// open_about_btn.addEventListener("click", e => {
//   about_div.style.display = "flex";
// })
// const close_about_btn = document.getElementById("btn-close-about")
// close_about_btn.addEventListener("click", e => {
//   about_div.style.display = "none";
// })
// // ============================================================================
// // UI Controls
// // ============================================================================
// const open_search = document.getElementById("btn-open-search")
// open_search.addEventListener("click", (e) => {
//   const search = document.getElementById("search")
//   search.style.display = "flex"
// })

// const close_search = function(e) {
//   if (e) {
//     e.preventDefault()
//   }
//   const search = document.getElementById("search")
//   search.style.display = "none"
// }
// const close_search_button = document.getElementById("btn-close-search")
// close_search_button.addEventListener("click", close_search)
// // On load
// handleSubmit(null)