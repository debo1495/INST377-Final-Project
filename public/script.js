const API = {
    incidents: "/api/incidents",
    locations: "/api/locations"
};

let map;
let markers;
let crimeChart;

// Initialize the dashboard

document.addEventListener("DOMContentLoaded", function () {
    initializeMap();
    initializeChart();
    loadSavedLocations();

    document.getElementById("search-form")
        .addEventListener("submit", searchIncidents);

    document.getElementById("save-location")
        .addEventListener("click", saveLocation);
});

// Leaflet Interactive Map

function initializeMap() {
    map = L.map("map").setView([38.9869, -76.9426], 14);

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            attribution: "&copy; OpenStreetMap contributors",
            maxZoom: 19
        }
    ).addTo(map);

    markers = L.layerGroup().addTo(map);
}

// Chart.js Crime Trends Chart

function initializeChart() {
    const canvas = document.getElementById("crime-chart");

    crimeChart = new Chart(canvas, {
        type: "bar",
        data: {
            labels: [],
            datasets: [{
                label: "Reported Incidents",
                data: [],
                backgroundColor: "#c8102e",
                borderRadius: 5
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            }
        }
    });
}

// Fetch Call 1 - Retrieve Crime Incidents

async function searchIncidents(event) {
    event.preventDefault();

    const location = document.getElementById("location").value.trim();
    const time = document.getElementById("time-filter").value;
    const days = document.getElementById("date-filter").value;

    const status = document.getElementById("status-message");

    if (!location) {
        status.textContent = "Please enter a location.";
        return;
    }

    status.textContent = "Loading crime incidents...";

    updateDashboard([], false);

    try {
        const params = new URLSearchParams({
            location: location,
            time: time,
            days: days
        });

        const response = await fetch(
            `${API.incidents}?${params}`
        );

        if (!response.ok) {
            throw new Error("Unable to retrieve incidents.");
        }

        const incidents = await response.json();

        if (!Array.isArray(incidents)) {
            throw new Error("Unexpected data format.");
        }

        updateDashboard(incidents);

        status.textContent = incidents.length
            ? `${incidents.length} reported incidents found.`
            : "No matching reports found. This does not guarantee safety.";

    } catch (error) {
        console.error(error);

        status.textContent =
            "Unable to load crime data. Check the backend connection.";
    }
}

// Update Dashboard

function updateDashboard(incidents, loaded = true) {
    document.getElementById("incident-count")
        .textContent = loaded ? incidents.length : "--";

    updateActivityLevel(incidents.length, loaded);
    updateCommonCrime(incidents);
    updateMap(incidents);
    updateChart(incidents);
    updateTable(incidents, loaded);
}

// Crime Activity Indicator

function updateActivityLevel(count, loaded) {
    const activity = document.getElementById("activity-level");
    const explanation = document.getElementById("score-explanation");

    activity.className = "";

    if (!loaded || count === 0) {
        activity.textContent = "Not Calculated";

        explanation.textContent =
            "Insufficient information to assign an activity level.";

        return;
    }

    let level;

    if (count < 10) {
        level = "Low";
    } else if (count < 25) {
        level = "Moderate";
    } else {
        level = "High";
    }

    activity.textContent = level;
    activity.classList.add(level.toLowerCase());

    explanation.textContent =
        `${level} reported activity based on ${count} matching incidents. ` +
        "This is an illustrative incident-count indicator, not a " +
        "validated safety or crime-risk prediction.";
}

// Find Most Reported Crime

function updateCommonCrime(incidents) {
    const counts = {};

    incidents.forEach(function (incident) {
        const type = incident.type || "Unknown";
        counts[type] = (counts[type] || 0) + 1;
    });

    const sorted = Object.entries(counts)
        .sort((a, b) => b[1] - a[1]);

    document.getElementById("common-crime")
        .textContent = sorted.length ? sorted[0][0] : "--";
}

// Update Leaflet Map

function updateMap(incidents) {
    markers.clearLayers();

    const coordinates = [];

    incidents.forEach(function (incident) {

        if (incident.latitude == null ||
            incident.longitude == null ||
            incident.latitude === "" ||
            incident.longitude === "") {
            return;
        }

        const latitude = Number(incident.latitude);
        const longitude = Number(incident.longitude);

        if (!Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            Math.abs(latitude) > 90 ||
            Math.abs(longitude) > 180) {
            return;
        }

        const popup = document.createElement("div");

        popup.textContent =
            `${incident.type || "Unknown"} | ` +
            `${incident.date || "Unknown date"} | ` +
            `${incident.location || "Unknown location"}`;

        L.marker([latitude, longitude])
            .bindPopup(popup)
            .addTo(markers);

        coordinates.push([latitude, longitude]);
    });

    if (coordinates.length > 0) {
        map.fitBounds(coordinates, {
            padding: [30, 30],
            maxZoom: 16
        });
    } else {
        map.setView([38.9869, -76.9426], 14);
    }
}

// Update Chart.js Chart

function updateChart(incidents) {
    const dates = {};

    incidents.forEach(function (incident) {
        const date = String(incident.date || "").slice(0, 10);

        if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            dates[date] = (dates[date] || 0) + 1;
        }
    });

    const labels = Object.keys(dates).sort();

    crimeChart.data.labels = labels;

    crimeChart.data.datasets[0].data =
        labels.map(date => dates[date]);

    crimeChart.update();
}

// Update Recent Crime Reports Table

function updateTable(incidents, loaded) {
    const table = document.getElementById("crime-table");

    table.replaceChildren();

    if (incidents.length === 0) {
        const row = table.insertRow();
        const cell = row.insertCell();

        cell.colSpan = 3;
        cell.textContent = loaded
            ? "No matching reports found."
            : "No crime data loaded.";

        return;
    }

    const recent = [...incidents].sort(function (a, b) {
        return String(b.date || "")
            .localeCompare(String(a.date || ""));
    });

    recent.slice(0, 25).forEach(function (incident) {
        const row = table.insertRow();

        row.insertCell().textContent =
            incident.type || "Unknown";

        row.insertCell().textContent =
            incident.date || "Unknown";

        row.insertCell().textContent =
            incident.location || "Unknown";
    });
}

// Fetch Call 2 - Retrieve Saved Locations

async function loadSavedLocations() {
    const list = document.getElementById("saved-locations");

    try {
        const response = await fetch(API.locations);

        if (!response.ok) {
            throw new Error("Unable to retrieve saved locations.");
        }

        const locations = await response.json();

        if (!Array.isArray(locations)) {
            throw new Error("Unexpected data format.");
        }

        list.replaceChildren();

        if (locations.length === 0) {
            const item = document.createElement("li");
            item.textContent = "No saved locations yet.";
            list.appendChild(item);
        }

        locations.forEach(function (entry) {
            const item = document.createElement("li");

            item.textContent = entry.location;

            list.appendChild(item);
        });

    } catch (error) {
        console.error(error);

        list.replaceChildren();

        const item = document.createElement("li");

        item.textContent =
            "Saved locations unavailable. Check backend connection.";

        list.appendChild(item);
    }
}

// Fetch Call 3 - Save a Location

async function saveLocation() {
    const location = document.getElementById("location").value.trim();

    const status = document.getElementById("status-message");

    if (!location) {
        status.textContent = "Please enter a location.";
        return;
    }

    try {
        const response = await fetch(API.locations, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                location: location
            })
        });

        if (!response.ok) {
            throw new Error("Unable to save location.");
        }

        status.textContent = "Location saved successfully!";

        await loadSavedLocations();

    } catch (error) {
        console.error(error);

        status.textContent =
            "Unable to save location. Check backend connection.";
    }
}

