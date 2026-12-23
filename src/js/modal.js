import image1 from "../../public/images/login.avif";
import image2 from "../../public/images/multitenancy.avif";
import image3 from "../../public/images/dashboard.avif";
import image4 from "../../public/images/data-table.avif";
import image5 from "../../public/images/profile-settings.avif";
import image6 from "../../public/images/field-mapping.avif";

// Screenshot galleries, one list per .portfolio-wrapper on the page.
const galleries = [[image1, image2, image3, image4, image5, image6]];

document.querySelectorAll(".portfolio-wrapper").forEach((wrapper, index) => {
  wrapper.addEventListener("click", () => openModal(galleries[index]));
});

let currentIndex = 0;
let onKeydown = null;
let scale = 1;
let moveX = 0;
let moveY = 0;

// Create portal for modal
function createModalPortal() {
  let portal = document.getElementById('modal-portal');
  if (!portal) {
    portal = document.createElement('div');
    portal.id = 'modal-portal';
    portal.style.position = 'fixed';
    portal.style.top = '0';
    portal.style.left = '0';
    portal.style.width = '100%';
    portal.style.height = '100%';
    portal.style.zIndex = '99999';
    portal.style.pointerEvents = 'none';
    portal.style.isolation = 'isolate';
    document.body.appendChild(portal);
  }
  return portal;
}

function openModal(images) {
  currentIndex = 0;
  scale = 1;
  moveX = 0;
  moveY = 0;

  const modal = createModal(images);
  const portal = createModalPortal();
  portal.style.pointerEvents = 'auto';
  portal.appendChild(modal);
  modal.style.display = "flex";

  document.body.style.overflow = "hidden";

  onKeydown = (e) => handleKeyPress(e, images, modal);
  document.addEventListener("keydown", onKeydown);
}

function createModal(images) {
  const modal = document.createElement("div");
  modal.classList.add("modal");
  modal.innerHTML = `
    <div class="modal-background">
      <button type="button" class="close" aria-label="Close">&#10005;</button>
      <div class="modal-content-wrapper">
        <img class="modal-content" id="modalImg" src="${images[currentIndex]}" alt="Screenshot of the affiliate platform">
      </div>
      <button type="button" class="prev" aria-label="Previous image">&#10094;</button>
      <button type="button" class="next" aria-label="Next image">&#10095;</button>
    </div>
  `;

  const closeButton = modal.querySelector(".close");
  const prevButton = modal.querySelector(".prev");
  const nextButton = modal.querySelector(".next");
  let modalImg = modal.querySelector(".modal-content");

  closeButton.addEventListener("click", () => closeModal(modal));

  const handlePrev = () => {
    modalImg = modal.querySelector(".modal-content");
    updateImage(images, -1, modalImg);
  };
  const handleNext = () => {
    modalImg = modal.querySelector(".modal-content");
    updateImage(images, 1, modalImg);
  };

  prevButton.addEventListener("click", handlePrev);
  nextButton.addEventListener("click", handleNext);

  modal.addEventListener("click", (e) => {
    if (e.target.classList.contains("modal-background")) closeModal(modal);
  });

  setupImageInteractions(modalImg, modal);

  return modal;
}

function updateImage(images, direction, modalImg) {
  const wasZoomed = scale > 1.01;
  const savedScale = scale;
  const savedMoveX = moveX;
  const savedMoveY = moveY;
  const savedWrapperStyles = {};

  const imageWrapper = modalImg.parentElement;
  if (imageWrapper && imageWrapper.classList.contains('modal-content-wrapper')) {
    savedWrapperStyles.width = imageWrapper.style.width;
    savedWrapperStyles.maxWidth = imageWrapper.style.maxWidth;
    savedWrapperStyles.height = imageWrapper.style.height;
    savedWrapperStyles.overflowY = imageWrapper.style.overflowY;
    savedWrapperStyles.overflowX = imageWrapper.style.overflowX;
  }

  currentIndex = (currentIndex + direction + images.length) % images.length;
  modalImg.src = images[currentIndex];

  if (!wasZoomed) {
    resetImagePosition(modalImg);
  }

  const modal = modalImg.closest('.modal');
  setupImageInteractions(modalImg, modal, wasZoomed, savedScale, savedMoveX, savedMoveY, savedWrapperStyles);
}

function setupImageInteractions(modalImg, modal, preserveZoom = false, savedScale = 1, savedMoveX = 0, savedMoveY = 0, savedWrapperStyles = {}) {
  if (preserveZoom) {
    scale = savedScale;
    moveX = savedMoveX;
    moveY = savedMoveY;

    const imageWrapper = modalImg.parentElement;
    if (imageWrapper && imageWrapper.classList.contains('modal-content-wrapper')) {
      imageWrapper.style.width = savedWrapperStyles.width || '';
      imageWrapper.style.maxWidth = savedWrapperStyles.maxWidth || '';
      imageWrapper.style.height = savedWrapperStyles.height || '';
      imageWrapper.style.overflowY = savedWrapperStyles.overflowY || '';
      imageWrapper.style.overflowX = savedWrapperStyles.overflowX || '';
    }
  } else {
    scale = 1;
    moveX = 0;
    moveY = 0;
  }

  modalImg.style.position = "relative";
  modalImg.style.transition = "transform 0.3s ease";
  modalImg.style.transform = `translate(${moveX}px, ${moveY}px) scale(${scale})`;
  modalImg.style.transformOrigin = preserveZoom ? 'center center' : '';
  modalImg.style.cursor = scale > 1 ? "zoom-out" : "zoom-in";

  if (!preserveZoom) {
    const imageWrapper = modalImg.parentElement;
    if (imageWrapper && imageWrapper.classList.contains('modal-content-wrapper')) {
      imageWrapper.style.width = '';
      imageWrapper.style.maxWidth = '';
      imageWrapper.style.height = '';
      imageWrapper.style.overflowY = '';
      imageWrapper.style.overflowX = '';
    }
  }

  if (modalImg._clickHandler) {
    modalImg.removeEventListener("click", modalImg._clickHandler);
    modalImg._clickHandler = null;
    modalImg._clickHandlerAdded = false;
  }

  modalImg._clickHandler = (e) => handleImageClick(modalImg, e);

  const addClickHandler = () => {
    if (modalImg._clickHandlerAdded) {
      return true;
    }

    if (modalImg.complete && modalImg.naturalWidth > 0 && modalImg.naturalHeight > 0) {
      setTimeout(() => {
        const rect = modalImg.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0 && !modalImg._clickHandlerAdded) {
          modalImg.addEventListener("click", modalImg._clickHandler);
          modalImg._clickHandlerAdded = true;
        }
      }, 50);
      return true;
    }
    return false;
  };

  addClickHandler();

  const loadHandler = () => {
    setTimeout(() => {
      if (!modalImg._clickHandlerAdded) {
        addClickHandler();
      }
      if (preserveZoom) {
        applyZoomAfterLoad(modalImg);
      }
    }, 100);
  };

  if (!modalImg.complete) {
    modalImg.addEventListener("load", loadHandler, { once: true });
  } else if (preserveZoom) {
    setTimeout(() => {
      applyZoomAfterLoad(modalImg);
    }, 100);
  }

  setTimeout(() => {
    if (!modalImg._clickHandlerAdded && modalImg.complete && modalImg.naturalWidth > 0) {
      addClickHandler();
    }
  }, 500);
}

function applyZoomAfterLoad(modalImg) {
  const imageWrapper = modalImg.parentElement;
  if (!imageWrapper || !imageWrapper.classList.contains('modal-content-wrapper')) {
    return;
  }

  if (!modalImg.complete || modalImg.naturalWidth === 0) {
    return;
  }

  modalImg.style.transformOrigin = 'center center';
  modalImg.style.transform = `translate(${moveX}px, ${moveY}px) scale(${scale})`;
  updateCursor(modalImg);

  if (scale > 1.01) {
    imageWrapper.style.width = imageWrapper.style.width || '100vw';
    imageWrapper.style.maxWidth = imageWrapper.style.maxWidth || '100vw';

    const aspectRatio = modalImg.naturalHeight / modalImg.naturalWidth;
    const scaledHeight = window.innerWidth * aspectRatio;

    if (scaledHeight > window.innerHeight) {
      imageWrapper.style.height = imageWrapper.style.height || '100vh';
      imageWrapper.style.overflowY = imageWrapper.style.overflowY || 'auto';
      imageWrapper.style.overflowX = imageWrapper.style.overflowX || 'hidden';
    }
  }
}



function handleImageClick(modalImg, event) {
  if (!modalImg.complete || modalImg.naturalWidth === 0) {
    modalImg.addEventListener('load', (e) => handleImageClick(modalImg, e), { once: true });
    return;
  }

  const imageWrapper = modalImg.parentElement;

  if (!imageWrapper || !modalImg.naturalWidth || !modalImg.naturalHeight) {
    return;
  }

  const rect = modalImg.getBoundingClientRect();
  let currentDisplayWidth = rect.width;

  if (scale > 1.01) {
    currentDisplayWidth = currentDisplayWidth / scale;
  }

  if (currentDisplayWidth === 0) {
    return;
  }

  const isZoomed = scale > 1.01;

  if (!isZoomed) {
    const targetScale = window.innerWidth / currentDisplayWidth;
    const imageRect = modalImg.getBoundingClientRect();

    scale = Math.max(1, targetScale);

    const imageCenterX = imageRect.left + imageRect.width / 2;
    const imageCenterY = imageRect.top + imageRect.height / 2;

    const scaledImageHeight = imageRect.height * scale;
    const topAfterScale = imageCenterY - scaledImageHeight / 2;

    moveY = -topAfterScale;
    moveX = 0;

    modalImg.style.transformOrigin = 'center center';

    imageWrapper.style.width = '100vw';
    imageWrapper.style.maxWidth = '100vw';

    const aspectRatio = modalImg.naturalHeight / modalImg.naturalWidth;
    const scaledHeight = window.innerWidth * aspectRatio;

    if (scaledHeight > window.innerHeight) {
      imageWrapper.style.height = '100vh';
      imageWrapper.style.overflowY = 'auto';
      imageWrapper.style.overflowX = 'hidden';
      setTimeout(() => {
        imageWrapper.scrollTop = 0;
      }, 0);
    } else {
      imageWrapper.style.height = 'auto';
      imageWrapper.style.overflowY = 'visible';
      imageWrapper.style.overflowX = 'visible';
    }
  } else {
    scale = 1;
    moveX = 0;
    moveY = 0;

    imageWrapper.style.width = '';
    imageWrapper.style.maxWidth = '';
    imageWrapper.style.height = '';
    imageWrapper.style.overflowY = '';
    imageWrapper.style.overflowX = '';
  }

  modalImg.style.transform = `translate(${moveX}px, ${moveY}px) scale(${scale})`;
  updateCursor(modalImg);
}

function resetImagePosition(modalImg) {
  scale = 1;
  moveX = 0;
  moveY = 0;
  modalImg.style.transform = `translate(0px, 0px) scale(1)`;
  modalImg.style.transformOrigin = '';
  modalImg.style.cursor = "zoom-in";

  const imageWrapper = modalImg.parentElement;
  if (imageWrapper && imageWrapper.classList.contains('modal-content-wrapper')) {
    imageWrapper.style.width = '';
    imageWrapper.style.maxWidth = '';
    imageWrapper.style.height = '';
    imageWrapper.style.overflowY = '';
    imageWrapper.style.overflowX = '';
  }
}

function updateCursor(modalImg) {
  modalImg.style.cursor = scale > 1 ? "zoom-out" : "zoom-in";
}

function handleKeyPress(e, images, modal) {
  if (e.key === "Escape") {
    closeModal(modal);
  } else if (e.key === "ArrowLeft") {
    updateImage(images, -1, document.getElementById("modalImg"));
  } else if (e.key === "ArrowRight") {
    updateImage(images, 1, document.getElementById("modalImg"));
  }
}

function closeModal(modal) {
  document.removeEventListener("keydown", onKeydown);

  scale = 1;
  moveX = 0;
  moveY = 0;

  document.body.style.overflow = "";

  modal.remove();

  const portal = document.getElementById('modal-portal');
  if (portal && portal.children.length === 0) {
    portal.style.pointerEvents = 'none';
  }
}
