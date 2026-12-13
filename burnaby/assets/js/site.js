(function () {
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", open ? "false" : "true");
      nav.classList.toggle("open", !open);
      document.body.classList.toggle("nav-open", !open);
    });
  }

  document.querySelectorAll(".nav-drop-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var drop = btn.closest(".nav-drop");
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", open ? "false" : "true");
      drop.classList.toggle("is-open", !open);
    });
  });

  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 4);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  document.querySelectorAll("[data-filter-group]").forEach(function (group) {
    var buttons = group.querySelectorAll("[data-filter]");
    var cards = group.querySelectorAll("[data-fits]");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var filter = btn.getAttribute("data-filter");
        buttons.forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
        cards.forEach(function (card) {
          var fits = (card.getAttribute("data-fits") || "").split(/\s+/);
          var show = filter === "all" || fits.indexOf(filter) !== -1;
          card.hidden = !show;
        });
      });
    });
  });

  var mapEl = document.getElementById("region-map");
  var mapData = document.getElementById("region-map-data");
  if (mapEl && mapData && window.L) {
    var places = JSON.parse(mapData.textContent);
    var map = L.map(mapEl, { scrollWheelZoom: false }).setView([49.23, -122.9], 10);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19
    }).addTo(map);
    var card = document.getElementById("region-card");
    var cardPhoto = document.getElementById("region-card-photo");
    var cardName = document.getElementById("region-card-name");
    var cardLine = document.getElementById("region-card-line");
    var cardLink = document.getElementById("region-card-link");
    function showPlace(place) {
      card.hidden = false;
      cardName.textContent = place.name;
      cardLine.textContent = place.line;
      cardLink.href = place.href;
      cardLink.textContent = "Open " + place.name;
      if (place.photo) {
        var cap = place.caption ? '<p class="shot-cap">' + place.caption + "</p>" : "";
        cardPhoto.innerHTML = '<img src="assets/img/' + place.photo + '" alt="' + place.alt.replace(/"/g, "") + '">' + cap;
      } else {
        cardPhoto.innerHTML = "";
      }
    }
    var labelSpec = {
      "North Shore": { dir: "top", offset: [0, -12] },
      "Vancouver": { dir: "left", offset: [-10, 0] },
      "Burnaby": { dir: "left", offset: [-10, 10] },
      "Richmond": { dir: "left", offset: [-10, 0] },
      "New Westminster": { dir: "left", offset: [-12, -8] },
      "Surrey": { dir: "right", offset: [12, 8] },
      "Port Moody": { dir: "top", offset: [-28, -14] },
      "Coquitlam": { dir: "right", offset: [14, -8] },
      "Port Coquitlam": { dir: "bottom", offset: [18, 12] },
      "Pitt Meadows": { dir: "top", offset: [0, -12] },
      "Maple Ridge": { dir: "right", offset: [12, 0] },
      "Langley": { dir: "bottom", offset: [0, 10] }
    };
    var markers = [];
    function bindLabel(marker, place) {
      var spec = labelSpec[place.name] || { dir: "top", offset: [0, -8] };
      marker.bindTooltip(place.name, {
        permanent: false,
        direction: spec.dir,
        className: "pin-label",
        offset: spec.offset,
        opacity: 1
      });
    }
    function refreshLabels() {
      var show = map.getZoom() >= 12;
      markers.forEach(function (item) {
        var tip = item.marker.getTooltip();
        if (!tip) return;
        tip.options.permanent = show;
        if (show) item.marker.openTooltip();
        else item.marker.closeTooltip();
      });
    }
    var bounds = [];
    places.forEach(function (place) {
      bounds.push([place.lat, place.lng]);
      var marker = L.circleMarker([place.lat, place.lng], {
        radius: 9,
        color: "#10243f",
        weight: 2,
        fillColor: "#1a4e86",
        fillOpacity: 0.95
      }).addTo(map);
      marker.on("click", function () { showPlace(place); });
      markers.push({ marker: marker, place: place });
    });
    markers.forEach(function (item) { bindLabel(item.marker, item.place); });
    map.on("zoomend", refreshLabels);
    if (bounds.length) map.fitBounds(bounds, { padding: [36, 36] });
    refreshLabels();
    if (places.length) showPlace(places[0]);
  }

  document.querySelectorAll("form.guide-form").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      var action = form.getAttribute("action") || "";
      if (action.indexOf("formsubmit.co") !== -1) return;
      event.preventDefault();
      var status = form.querySelector(".form-status");
      var endpoint = (form.getAttribute("data-endpoint") || "").trim();
      var name = (form.querySelector("[name=name]") || {}).value || "";
      var email = (form.querySelector("[name=email]") || {}).value || "";
      name = name.trim();
      email = email.trim();
      if (!name || !email || email.indexOf("@") === -1) {
        if (status) {
          status.hidden = false;
          status.className = "form-status show error";
          status.textContent = "Add your name and a real email address.";
        }
        return;
      }
      if (!endpoint || endpoint === "FORM_ENDPOINT") {
        if (status) {
          status.hidden = false;
          status.className = "form-status show placeholder";
          status.textContent = "Nothing was sent. This form is not connected yet.";
        }
        return;
      }
      var body = new FormData(form);
      fetch(endpoint, { method: "POST", body: body, headers: { Accept: "application/json" } })
        .then(function (res) {
          if (!res.ok) throw new Error("bad status");
          var guide = form.querySelector("[name=guide]");
          var id = guide ? guide.value : "";
          window.location.href = "thank-you.html?guide=" + encodeURIComponent(id);
        })
        .catch(function () {
          if (status) {
            status.hidden = false;
            status.className = "form-status show error";
            status.textContent = "The form could not be sent. Nothing left this page. You can email devin@axfordrealestate.ca instead.";
          }
        });
    });
  });
})();
