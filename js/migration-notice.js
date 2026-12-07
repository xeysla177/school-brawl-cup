(() => {
  const NEW_SITE = "https://cup.brawlcup.workers.dev/";
  const BANNER_CLASS = "migration-bar";

  const STYLES = `
    .${BANNER_CLASS} {
      position: sticky;
      top: 0;
      z-index: 9999;
      background: #0e0f12;
      color: #ffffff;
      border-bottom: 1px solid rgba(255, 255, 255, 0.16);
      font-family: Manrope, "Segoe UI", system-ui, -apple-system, sans-serif;
    }
    .${BANNER_CLASS}__inner {
      max-width: 1180px;
      margin: 0 auto;
      padding: 12px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px 24px;
      flex-wrap: wrap;
    }
    .${BANNER_CLASS}__text {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .${BANNER_CLASS}__title {
      font-size: 15px;
      font-weight: 800;
      line-height: 1.3;
      letter-spacing: 0.2px;
    }
    .${BANNER_CLASS}__sub {
      font-size: 13px;
      font-weight: 500;
      line-height: 1.4;
      color: #b9bac4;
    }
    .${BANNER_CLASS}__link {
      flex: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 42px;
      padding: 0 18px;
      border-radius: 8px;
      background: #d7ff3f;
      color: #0e0f12;
      font-size: 14px;
      font-weight: 800;
      line-height: 1;
      text-decoration: none;
      white-space: nowrap;
    }
    .${BANNER_CLASS}__link:hover,
    .${BANNER_CLASS}__link:focus-visible {
      background: #e7ff86;
    }
    .${BANNER_CLASS}__link:focus-visible {
      outline: 2px solid #ffffff;
      outline-offset: 2px;
    }
    @media (max-width: 640px) {
      .${BANNER_CLASS}__inner {
        padding: 12px 16px;
      }
      .${BANNER_CLASS}__text {
        flex: 1 1 190px;
      }
      .${BANNER_CLASS}__sub {
        font-size: 12px;
      }
      .${BANNER_CLASS}__link {
        flex: 1 1 100%;
        min-height: 44px;
      }
    }
  `;

  const render = () => {
    if (document.querySelector(`.${BANNER_CLASS}`)) return;

    const style = document.createElement("style");
    style.textContent = STYLES;
    document.head.appendChild(style);

    const banner = document.createElement("div");
    banner.className = BANNER_CLASS;
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Сайт переехал");
    banner.innerHTML = `
      <div class="${BANNER_CLASS}__inner">
        <div class="${BANNER_CLASS}__text">
          <span class="${BANNER_CLASS}__title">Мы переехали</span>
          <span class="${BANNER_CLASS}__sub">SCHOOL BRAWL CUP теперь на cup.brawlcup.workers.dev. Регистрация и информация — только там.</span>
        </div>
        <a class="${BANNER_CLASS}__link" href="${NEW_SITE}">Перейти на новый сайт →</a>
      </div>
    `;
    document.body.insertBefore(banner, document.body.firstChild);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }
})();
