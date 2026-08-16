// Small UI helpers for scaffolded site
document.addEventListener('DOMContentLoaded', function(){
  var y = new Date().getFullYear();
  var yearEl = document.getElementById('year');
  if(yearEl) yearEl.textContent = y;

  var whatsappBtn = document.getElementById('whatsappBtn');
  var clientName = document.getElementById('clientName');
  var clientMessage = document.getElementById('clientMessage');

  if(whatsappBtn){
    whatsappBtn.addEventListener('click', function(e){
      e.preventDefault();
      var name = clientName.value.trim() || 'Client';
      var message = clientMessage.value.trim() || 'I am interested in your photography services';
      var whatsappMessage = encodeURIComponent('Hi! My name is ' + name + '. ' + message);
      var whatsappUrl = 'https://wa.me/233270077851?text=' + whatsappMessage;
      window.open(whatsappUrl, '_blank');
    });
  }

  var defaultGallery = [
    { id: 'img-1', category: 'lifestyle', image: 'IMG_2119.JPG', caption: 'Lifestyle Portrait Session — A candid moment capturing authentic personality and elegance in natural light.' },
    { id: 'img-2', category: 'lifestyle', image: 'IMG_2121.JPG', caption: 'Professional Lifestyle Photography — Capturing authentic moments and natural confidence.' },
    { id: 'img-3', category: 'branding', image: 'IMG_2292.JPG', caption: 'Product & Branding Photography — Professional studio lighting and composition.' },
    { id: 'img-4', category: 'branding', image: 'IMG_2295.JPG', caption: 'Branding & Product Photography — Sophisticated still-life composition.' },
    { id: 'img-5', category: 'branding', image: 'IMG_2302.JPG', caption: 'Professional Product Shoot — Clean, minimalist styling and composition.' },
    { id: 'img-6', category: 'photoshoot', image: '11.JPG', caption: 'Professional Photoshoot — Studio session with dynamic poses and professional lighting.' },
    { id: 'img-7', category: 'photoshoot', image: '2.JPG', caption: 'Studio Photoshoot Session — High-quality portrait with professional composition.' },
    { id: 'img-8', category: 'photoshoot', image: '569debde-3c88-4170-9960-cc373b0359c3.PNG', caption: 'Professional Photoshoot — Expertly composed studio portrait session.' },
    { id: 'img-9', category: 'photoshoot', image: 'f0754b64-7203-4fca-af51-07673c70c499.PNG', caption: 'Studio Photoshoot — Professional portrait with striking lighting.' },
    { id: 'img-10', category: 'photoshoot', image: '1779359493558.031.JPG', caption: 'Professional Photoshoot — High-end portrait with meticulous lighting.' },
    { id: 'img-11', category: 'photoshoot', image: '1779359536607.568.JPG', caption: 'Studio Session — Professional poses and lighting techniques.' },
    { id: 'img-12', category: 'photoshoot', image: '1779359610618.612.JPG', caption: 'Professional Photoshoot — Dynamic session with creative composition.' },
    { id: 'img-13', category: 'events', image: 'IMG_1201.JPG', caption: 'Corporate Event Photography — Professional event coverage.' },
    { id: 'img-15', category: 'events', image: '8.JPG', caption: 'Corporate & Events — Professional event documentation.' }
  ];

  var galleryData = defaultGallery.slice();
  var activeFilter = 'all';
  var visibleImages = [];
  var isAdmin = false;
  var adminToken = null;
  var defaultAbout = 'Professional photographer focused on elegant, timeless imagery. More content coming soon.';
  var aboutText = defaultAbout;

  function loadGalleryData(){
    return fetch('/api/content')
      .then(function(response){ return response.json(); })
      .then(function(data){
        galleryData = Array.isArray(data.gallery) && data.gallery.length ? data.gallery : defaultGallery;
        aboutText = data.about || defaultAbout;
        renderAboutContent();
        renderGallery();
      })
      .catch(function(){
        galleryData = defaultGallery.slice();
        aboutText = defaultAbout;
        renderAboutContent();
        renderGallery();
      });
  }

  function getAuthHeaders(){
    return adminToken ? { 'Authorization': 'Bearer ' + adminToken } : {};
  }

  function checkAdminPasswordConfigured(){
    return fetch('/api/admin/status')
      .then(function(response){ return response.json(); })
      .then(function(data){ return Boolean(data.hasPassword); })
      .catch(function(){ return true; });
  }

  function saveGalleryData(){
    return fetch('/api/gallery', {
      method: 'POST',
      headers: Object.assign({ 'Content-Type': 'application/json' }, getAuthHeaders()),
      body: JSON.stringify(galleryData[0])
    }).then(function(){
      return loadGalleryData();
    });
  }

  function saveAboutText(){
    return fetch('/api/about', {
      method: 'POST',
      headers: Object.assign({ 'Content-Type': 'application/json' }, getAuthHeaders()),
      body: JSON.stringify({ about: aboutText })
    }).then(function(){ return loadGalleryData(); });
  }

  function renderAboutContent(){
    var aboutTextEl = document.getElementById('aboutText');
    if(aboutTextEl){
      aboutTextEl.textContent = aboutText;
    }
    var aboutEditor = document.getElementById('aboutEditor');
    if(aboutEditor){
      aboutEditor.value = aboutText;
    }
  }

  function renderGallery(){
    var grid = document.getElementById('galleryGrid');
    if(!grid) return;

    var filtered = galleryData.filter(function(item){
      return activeFilter === 'all' || item.category === activeFilter;
    });

    grid.innerHTML = '';
    visibleImages = [];

    filtered.forEach(function(item){
      var card = document.createElement('div');
      card.className = 'gallery-item';
      card.setAttribute('data-category', item.category);

      var imageSrc = item.image.indexOf('data:') === 0 ? item.image : 'images/' + item.image;
      var actions = [
        '<div class="gallery-actions">',
        '  <button class="gallery-trigger" data-image="' + item.image + '" data-caption="' + escapeHtml(item.caption) + '">View</button>'
      ];
      if(isAdmin){
        actions.push('  <button class="delete-btn" data-id="' + item.id + '">Delete</button>');
      }
      actions.push('</div>');

      card.innerHTML = [
        '<div class="thumbnail" style="background-image: url(\'' + imageSrc + '\')"></div>',
        actions.join('')
      ].join('');

      grid.appendChild(card);
      visibleImages.push(card.querySelector('.gallery-trigger'));
    });

    bindGalleryEvents();
  }

  function escapeHtml(text){
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function bindGalleryEvents(){
    var grid = document.getElementById('galleryGrid');
    if(!grid) return;

    grid.querySelectorAll('.gallery-trigger').forEach(function(trigger){
      trigger.addEventListener('click', function(e){
        e.preventDefault();
        openLightbox(trigger);
      });
    });

    grid.querySelectorAll('.delete-btn').forEach(function(btn){
      btn.addEventListener('click', function(e){
        e.preventDefault();
        var id = btn.getAttribute('data-id');
        fetch('/api/gallery/' + id, {
          method: 'DELETE',
          headers: getAuthHeaders()
        })
          .then(function(response){
            if(response.status === 401){
              throw new Error('Unauthorized');
            }
            return loadGalleryData();
          })
          .catch(function(){
            alert('Your session expired. Please sign in again.');
          });
      });
    });
  }

  document.querySelectorAll('.filter-btn').forEach(function(btn){
    btn.addEventListener('click', function(){
      activeFilter = this.getAttribute('data-filter');
      document.querySelectorAll('.filter-btn').forEach(function(b){ b.classList.remove('active'); });
      this.classList.add('active');
      renderGallery();
    });
  });

  var toggleAdminBtn = document.getElementById('toggleAdmin');
  var adminPanel = document.getElementById('adminPanel');
  function showAdminStatusMessage(message, type){
    var messageEl = document.getElementById('adminStatusMessage');
    if(!messageEl){
      return;
    }
    messageEl.textContent = message;
    messageEl.hidden = false;
    messageEl.className = 'admin-status-message ' + (type === 'success' ? 'success' : 'error');
    setTimeout(function(){
      messageEl.hidden = true;
      messageEl.textContent = '';
      messageEl.className = 'admin-status-message';
    }, 5000);
  }

  if(toggleAdminBtn && adminPanel){
    toggleAdminBtn.addEventListener('click', function(){
      if(adminPanel.hidden){
        checkAdminPasswordConfigured().then(function(hasPassword){
          var password;
          var endpoint;

          if(hasPassword){
            password = window.prompt('Enter admin password to manage the gallery');
            endpoint = '/api/admin/login';
          } else {
            password = window.prompt('Set a new admin password to protect the gallery manager');
            if(!password){
              throw new Error('cancel');
            }
            var confirmPassword = window.prompt('Confirm the new admin password');
            if(password !== confirmPassword){
              throw new Error('mismatch');
            }
            endpoint = '/api/admin/setup';
          }

          if(!password){
            throw new Error('cancel');
          }

          return fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: password })
          });
        }).then(function(response){
          if(!response.ok){
            if(response.status === 401){
              throw new Error('Unauthorized');
            }
            if(response.status === 400){
              throw new Error('Bad request');
            }
            if(response.status === 403){
              throw new Error('Already configured');
            }
            throw new Error('Server error');
          }
          return response.json();
        }).then(function(data){
          if(data && data.ok){
            adminToken = data.token || null;
            isAdmin = true;
            adminPanel.hidden = false;
            toggleAdminBtn.textContent = 'Close Admin';
            renderAboutContent();
            renderGallery();
          } else {
            showAdminStatusMessage('Access denied. Please try again.', 'error');
          }
        }).catch(function(error){
          if(error.message === 'mismatch'){
            showAdminStatusMessage('Passwords did not match. Please try again.', 'error');
          } else if(error.message === 'cancel'){
            return;
          } else if(error.message === 'Unauthorized'){
            showAdminStatusMessage('Access denied. Please check the password and try again.', 'error');
          } else if(error.message === 'Bad request'){
            showAdminStatusMessage('Invalid password. Please try again.', 'error');
          } else if(error.message === 'Already configured'){
            showAdminStatusMessage('Admin password is already configured. Please reload and log in again.', 'error');
          } else {
            showAdminStatusMessage('Could not sign in. Please try again later.', 'error');
          }
        });
      } else {
        adminToken = null;
        isAdmin = false;
        adminPanel.hidden = true;
        toggleAdminBtn.textContent = 'Manage Gallery';
        renderGallery();
      }
    });
  }

  var aboutSaveBtn = document.getElementById('aboutSaveBtn');
  if(aboutSaveBtn){
    aboutSaveBtn.addEventListener('click', function(){
      var aboutEditor = document.getElementById('aboutEditor');
      if(!aboutEditor){
        return;
      }
      if(!isAdmin){
        alert('Please sign in to update the About section.');
        return;
      }
      aboutText = aboutEditor.value.trim() || defaultAbout;
      saveAboutText().then(function(){
        renderAboutContent();
        alert('About section updated.');
      }).catch(function(){
        alert('Your session expired. Please sign in again.');
      });
    });
  }

  var adminResetBtn = document.getElementById('adminResetBtn');
  if(adminResetBtn){
    adminResetBtn.addEventListener('click', function(){
      if(!isAdmin){
        showAdminStatusMessage('Please sign in to reset the admin password.', 'error');
        return;
      }

      var newPassword = window.prompt('Enter a new admin password');
      if(!newPassword){
        return;
      }
      var confirmPassword = window.prompt('Confirm the new admin password');
      if(newPassword !== confirmPassword){
        showAdminStatusMessage('Passwords did not match. Please try again.', 'error');
        return;
      }

      fetch('/api/admin/reset', {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': 'application/json' }, getAuthHeaders()),
        body: JSON.stringify({ password: newPassword })
      }).then(function(response){
        if(!response.ok){
          throw new Error('Unable to reset password.');
        }
        return response.json();
      }).then(function(data){
        if(data && data.ok){
          showAdminStatusMessage('Admin password has been reset successfully.', 'success');
        } else {
          showAdminStatusMessage('Could not reset the password. Please try again.', 'error');
        }
      }).catch(function(){
        showAdminStatusMessage('Could not reset the password. Please try again.', 'error');
      });
    });
  }

  var adminAddBtn = document.getElementById('adminAddBtn');
  var adminImageInput = document.getElementById('adminImage');
  var adminCaptionInput = document.getElementById('adminCaption');
  var adminCategorySelect = document.getElementById('adminCategory');
  if(adminAddBtn && adminImageInput && adminCaptionInput && adminCategorySelect){
    adminAddBtn.addEventListener('click', function(){
      if(!isAdmin){
        alert('Please sign in to add a photo.');
        return;
      }

      var file = adminImageInput.files && adminImageInput.files[0];
      if(!file){
        alert('Please choose an image first.');
        return;
      }
      var reader = new FileReader();
      reader.onload = function(){
        var newItem = {
          id: 'img-' + Date.now(),
          category: adminCategorySelect.value,
          image: reader.result,
          caption: adminCaptionInput.value.trim() || 'New gallery image'
        };
        fetch('/api/gallery', {
          method: 'POST',
          headers: Object.assign({ 'Content-Type': 'application/json' }, getAuthHeaders()),
          body: JSON.stringify(newItem)
        }).then(function(response){
          if(response.status === 401){
            throw new Error('Unauthorized');
          }
          return response.json();
        }).then(function(){
          adminImageInput.value = '';
          adminCaptionInput.value = '';
          return loadGalleryData();
        }).catch(function(){
          alert('Your session expired. Please sign in again.');
        });
      };
      reader.readAsDataURL(file);
    });
  }

  var lightbox = document.getElementById('lightbox');
  var lightboxImage = document.getElementById('lightbox-image');
  var lightboxCaption = document.getElementById('lightbox-caption');
  var lightboxClose = document.querySelector('.lightbox-close');
  var lightboxPrev = document.getElementById('lightbox-prev');
  var lightboxNext = document.getElementById('lightbox-next');
  var currentIndex = 0;

  function openLightbox(trigger){
    var img = trigger.getAttribute('data-image');
    var caption = trigger.getAttribute('data-caption');
    var imageSrc = img.indexOf('data:') === 0 ? img : 'images/' + img;
    lightboxImage.src = imageSrc;
    lightboxImage.alt = caption;
    lightboxCaption.textContent = caption;
    lightbox.classList.add('active');
    currentIndex = visibleImages.indexOf(trigger);
  }

  function closeLightbox(){
    lightbox.classList.remove('active');
  }

  function showImage(index){
    if(!visibleImages.length) return;
    if(index < 0) index = visibleImages.length - 1;
    if(index >= visibleImages.length) index = 0;
    currentIndex = index;
    openLightbox(visibleImages[index]);
  }

  if(lightboxClose){
    lightboxClose.addEventListener('click', closeLightbox);
  }
  if(lightbox){
    lightbox.addEventListener('click', function(e){ if(e.target === lightbox) closeLightbox(); });
  }
  if(lightboxPrev){
    lightboxPrev.addEventListener('click', function(){ showImage(currentIndex - 1); });
  }
  if(lightboxNext){
    lightboxNext.addEventListener('click', function(){ showImage(currentIndex + 1); });
  }

  document.addEventListener('keydown', function(e){
    if(!lightbox.classList.contains('active')) return;
    if(e.key === 'ArrowLeft') showImage(currentIndex - 1);
    if(e.key === 'ArrowRight') showImage(currentIndex + 1);
    if(e.key === 'Escape') closeLightbox();
  });

  loadGalleryData();
});
