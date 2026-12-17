const main = document.querySelector("main");
const quiz = [
  [
    "Какая служба преобразует доменное имя в IP-адрес?",
    "DNS DHCP NTP",
    "Ищите систему доменных имён.",
  ],
  [
    "Какой протокол автоматически выдаёт IP-адрес и шлюз?",
    "DHCP DNS ARP",
    "Клиент получает настройки в аренду.",
  ],
  [
    "Как узнать MAC-адрес соседа по его IPv4-адресу?",
    "ARP DNS TCP",
    "Нужно разрешение адресов в локальной сети.",
  ],
  [
    "Какой протокол использует обычный ping для IPv4?",
    "ICMP UDP HTTP",
    "Он передаёт управляющие сообщения и эхо-запросы.",
  ],
  [
    "Какой транспорт обеспечивает доставку байтов по порядку?",
    "TCP UDP ICMP",
    "Он использует подтверждения и повторную передачу.",
  ],
  [
    "Какой транспорт отправляет датаграммы без установки соединения?",
    "UDP TCP TLS",
    "Этот протокол не гарантирует доставку.",
  ],
  [
    "Что защищает данные HTTPS при передаче?",
    "TLS ARP DHCP",
    "Протокол использует сертификаты и шифрование.",
  ],
  [
    "Какой протокол синхронизирует часы компьютеров?",
    "NTP SMTP DNS",
    "Обычно используется UDP-порт 123.",
  ],
  [
    "Какой протокол передаёт почту между серверами?",
    "SMTP IMAP SSH",
    "IMAP читает почту, а нужен протокол отправки.",
  ],
  [
    "Какой протокол даёт защищённый доступ к командной оболочке?",
    "SSH Telnet HTTP",
    "По умолчанию используется TCP-порт 22.",
  ],
];
const services = ["HTTPS", "SSH", "DNS", "HTTP", "NTP", "SMTP"];
const ports = ["443", "22", "53", "80", "123", "25"];
const chains = ["INPUT", "OUTPUT", "FORWARD"];
const actions = ["ACCEPT", "DROP", "REJECT"];
const fields = [chains, ["tcp", "udp"], ports, actions];
const tasks = [
  [0, 0, 0],
  [1, 1, 0],
  [2, 2, 0],
  [3, 0, 1],
  [4, 1, 0],
  [5, 2, 2],
  [1, 0, 2],
  [0, 2, 0],
  [2, 1, 0],
  [3, 1, 1],
  [4, 0, 1],
  [5, 1, 2],
  [0, 1, 0],
  [1, 2, 1],
  [3, 2, 2],
].map(([s, c, a]) => {
  const protocol = [2, 4].includes(s) ? "udp" : "tcp";
  const direction = ["входящий", "исходящий", "транзитный"][c];
  const action = ["Разрешите", "Молча отбросьте", "Отклоните с уведомлением"][
    a
  ];
  return [
    action +
      " " +
      direction +
      " трафик " +
      services[s] +
      " (" +
      protocol.toUpperCase() +
      ").",
    [chains[c], protocol, ports[s], actions[a]],
  ];
});
const builder = location.pathname.endsWith("iptables-builder.html");
const total = builder ? tasks.length : quiz.length;
let index = 0,
  score = 0,
  manual = false,
  parts = [],
  typed = "",
  retry = false;
const command = ([c = "___", p = "___", d = "___", a = "___"]) =>
  "iptables -A " + c + " -p " + p + " --dport " + d + " -j " + a;

function button(label, click, style = "") {
  const el = document.createElement("button");
  el.textContent = label;
  el.onclick = click;
  el.className = style;
  return el;
}
const theme = document.querySelector("#theme");
const system = matchMedia("(prefers-color-scheme: dark)");
let preference;
try {
  preference = localStorage.getItem("netlab-theme");
} catch {}
function paint() {
  const dark = preference ? preference === "dark" : system.matches;
  document.documentElement.classList.toggle("dark", dark);
  theme.setAttribute("aria-checked", dark);
  theme.textContent = dark ? "☾" : "☀";
}
system.onchange = paint;
theme.onclick = () => {
  preference = document.documentElement.classList.contains("dark")
    ? "light"
    : "dark";
  try {
    localStorage.setItem("netlab-theme", preference);
  } catch {}
  paint();
};
paint();

function topic(icon, title, test, count, link, label) {
  return `<details><summary><img src="pixel/${icon}.svg" alt="">${title}</summary>
 <div class="test"><b>${test}</b><span>${count}</span><a class="cta" href="${link}">${label} →</a></div></details>`;
}
let selected = "",
  hintOpen = false;
function resetAnswer() {
  selected = typed = "";
  parts = [];
  retry = hintOpen = false;
}
function show() {
  if (!builder && location.hash !== "#quiz") {
    index = score = 0;
    resetAnswer();
    main.innerHTML =
      '<h1 class="home">Темы тестов</h1>' +
      topic(
        "network",
        "Компьютерные сети",
        "Сетевые протоколы",
        quiz.length + " вопросов",
        "#quiz",
        "Начать тест",
      ) +
      topic(
        "firewall",
        "Безопасность Linux",
        "Конструктор iptables",
        tasks.length + " заданий",
        "iptables-builder.html",
        "Собрать правило",
      );
    return;
  }
  const title = builder ? "Конструктор iptables" : "Сетевые протоколы";
  main.innerHTML = `<a href="index.html">← Все темы</a>
 <h1>${builder ? '<img src="pixel/firewall.svg" alt="">' : ""}${title}</h1><article></article>`;
  const panel = main.querySelector("article");
  if (index === total) {
    panel.innerHTML = `<h2>Результат — ${score} из ${total}</h2>`;
    panel.append(
      button(
        "Пройти заново",
        () => {
          index = score = 0;
          show();
        },
        "cta",
      ),
    );
    return;
  }
  const [question, answers, tip] = (builder ? tasks : quiz)[index];
  const correct = builder ? command(answers) : answers.split(" ")[0];
  const hint = builder
    ? "Порт назначения — " +
      answers[2] +
      ". Проверьте направление трафика и действие в справочнике."
    : tip;
  panel.innerHTML = `<div class="meter"><div>${Array.from({ length: total }, (_, i) => (i <= index ? "<i></i>" : "<em></em>")).join("")}</div>${builder ? "Задание" : "Вопрос"} ${index + 1} из ${total}</div>
 <div class="tabs"></div><h2>${question}</h2><section></section><footer></footer><aside aria-live="polite"></aside>`;
  const area = panel.querySelector("section"),
    footer = panel.querySelector("footer"),
    note = panel.querySelector("aside"),
    tabs = panel.querySelector(".tabs");
  function check() {
    const value = builder ? (manual ? typed : command(parts)) : selected;
    const ok =
      value
        .trim()
        .replace(/\s+/g, " ")
        .replace(/^sudo /, "") === correct;
    tabs.remove();
    area.replaceChildren();
    footer.replaceChildren();
    if (!ok && !retry) {
      retry = true;
      note.textContent = "Подсказка: " + hint;
      footer.append(
        button(
          "Попробовать ещё раз",
          () => {
            parts = [];
            selected = "";
            hintOpen = true;
            show();
          },
          "cta",
        ),
      );
    } else {
      if (ok) score++;
      note.textContent = (ok ? "Верно! " : "Правильный ответ: ") + correct;
      footer.append(
        button(
          index + 1 === total ? "Результат" : "Далее →",
          () => {
            index++;
            resetAnswer();
            show();
          },
          "cta",
        ),
      );
    }
    footer.firstChild.focus();
  }
  const submit = button("Проверить", check, "cta");
  const help = button(
    "Подсказка",
    () => {
      hintOpen = !hintOpen;
      note.textContent = hintOpen ? hint : "";
    },
    "help",
  );
  footer.append(submit, help);
  if (hintOpen) note.textContent = hint;
  const choices = document.createElement("div");
  choices.className = "choices";
  if (!builder) {
    const options = answers.split(" ");
    options.splice([0, 2, 1, 1, 0, 2, 0, 1, 2, 0][index], 0, options.shift());
    submit.disabled = true;
    options.forEach((x) => {
      const label = document.createElement("label");
      label.innerHTML = `<input type="radio" name="answer" value="${x}"> ${x}`;
      label.onchange = () => {
        selected = x;
        submit.disabled = false;
      };
      choices.append(label);
    });
    area.append(choices);
    return;
  }
  ["По шагам", "Вручную"].forEach((label, i) =>
    tabs.append(
      button(
        label,
        () => {
          manual = Boolean(i);
          show();
        },
        manual === Boolean(i) ? "cta" : "",
      ),
    ),
  );
  if (manual) {
    area.innerHTML =
      '<input class="terminal" aria-label="Команда iptables" placeholder="iptables -A …" autocomplete="off" spellcheck="false"><p>Формат: iptables -A … -p … --dport … -j …</p>';
    const input = area.firstChild;
    input.value = typed;
    submit.disabled = !typed.trim();
    input.oninput = () => {
      typed = input.value;
      submit.disabled = !typed.trim();
    };
    input.onkeydown = (e) => {
      if (e.key === "Enter") submit.click();
    };
    input.focus();
  } else {
    area.innerHTML = '<code class="terminal">' + command(parts) + "</code>";
    submit.disabled = parts.length < fields.length;
    if (submit.disabled) {
      area.append(
        ["Цепочка", "Протокол", "Порт назначения", "Действие"][parts.length],
        choices,
      );
      fields[parts.length].forEach((x) =>
        choices.append(
          button(x, () => {
            parts.push(x);
            show();
          }),
        ),
      );
    }
    if (parts.length)
      footer.append(
        button("Отменить шаг", () => {
          parts.pop();
          show();
        }),
      );
  }
}
window.onhashchange = show;
show();
