// ============================================================
// BST Node & Tree
// ============================================================
class BSTNode {
  constructor(student) {
    this.student = student;
    this.left = null;
    this.right = null;
  }
}

class BST {
  constructor() {
    this.root = null;
    this.size = 0;
  }

  insert(student) {
    const node = new BSTNode(student);
    if (!this.root) {
      this.root = node;
      this.size++;
      return;
    }
    let current = this.root;
    while (true) {
      if (student.finalScore <= current.student.finalScore) {
        if (!current.left) { current.left = node; break; }
        current = current.left;
      } else {
        if (!current.right) { current.right = node; break; }
        current = current.right;
      }
    }
    this.size++;
  }

  // --------------- RECURSIVE TRAVERSALS ---------------
  inorderRecursive(node = this.root, result = []) {
    if (!node) return result;
    this.inorderRecursive(node.left, result);
    result.push(node.student);
    this.inorderRecursive(node.right, result);
    return result;
  }

  preorderRecursive(node = this.root, result = []) {
    if (!node) return result;
    result.push(node.student);
    this.preorderRecursive(node.left, result);
    this.preorderRecursive(node.right, result);
    return result;
  }

  postorderRecursive(node = this.root, result = []) {
    if (!node) return result;
    this.postorderRecursive(node.left, result);
    this.postorderRecursive(node.right, result);
    result.push(node.student);
    return result;
  }

  // --------------- ITERATIVE TRAVERSALS ---------------
  inorderIterative() {
    const result = [];
    const stack = [];
    let current = this.root;
    while (current || stack.length) {
      while (current) {
        stack.push(current);
        current = current.left;
      }
      current = stack.pop();
      result.push(current.student);
      current = current.right;
    }
    return result;
  }

  preorderIterative() {
    const result = [];
    if (!this.root) return result;
    const stack = [this.root];
    while (stack.length) {
      const node = stack.pop();
      result.push(node.student);
      if (node.right) stack.push(node.right);
      if (node.left) stack.push(node.left);
    }
    return result;
  }

  postorderIterative() {
    const result = [];
    if (!this.root) return result;
    const stack = [this.root];
    while (stack.length) {
      const node = stack.pop();
      result.unshift(node.student);
      if (node.left) stack.push(node.left);
      if (node.right) stack.push(node.right);
    }
    return result;
  }

  // --------------- RANGE SEARCH (memanfaatkan properti BST) ---------------
  // Properti insert: subtree kiri berisi nilai <= v, subtree kanan berisi nilai > v.
  // Pemangkasan (pruning):
  //   v <  low   -> seluruh subtree kiri  pasti <  low  -> tidak perlu dikunjungi
  //   v >  high  -> seluruh subtree kanan pasti >  high -> tidak perlu dikunjungi
  // Kompleksitas: O(log n + k) pada pohon seimbang, O(n) pada pohon miring.

  searchRangeRecursive(low, high, node = this.root, result = []) {
    if (!node) return result;
    const v = node.student.finalScore;

    // hanya turun ke kiri jika masih mungkin ada nilai >= low
    if (v >= low) this.searchRangeRecursive(low, high, node.left, result);

    if (v >= low && v <= high) result.push(node.student);   // operasi dasar (visit)

    // hanya turun ke kanan jika masih mungkin ada nilai <= high
    if (v <= high) this.searchRangeRecursive(low, high, node.right, result);

    return result;
  }

  searchRangeIterative(low, high) {
    const result = [];
    const stack = [];
    let current = this.root;

    while (current || stack.length) {
      while (current) {
        stack.push(current);
        // pangkas subtree kiri jika nilai node sudah di bawah batas bawah
        current = current.student.finalScore >= low ? current.left : null;
      }
      current = stack.pop();
      const v = current.student.finalScore;
      if (v >= low && v <= high) result.push(current.student);   // operasi dasar (visit)
      // pangkas subtree kanan jika nilai node sudah di atas batas atas
      current = v <= high ? current.right : null;
    }
    return result;
  }

  // dispatcher agar pemanggilan dari UI tetap sama
  searchRange(low, high, method = "iterative") {
    return method === "recursive"
      ? this.searchRangeRecursive(low, high)
      : this.searchRangeIterative(low, high);
  }
}

// ============================================================
// CSV Parser & Data
// ============================================================
let allStudents = [];
let bst = null;

async function loadCSV() {
  const resp = await fetch("data/StudentsPerformance.csv");
  const text = await resp.text();
  const lines = text.trim().split("\n");
  const students = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g);
    if (!cols || cols.length < 8) continue;
    const clean = cols.map(c => c.replace(/^"|"$/g, "").trim());
    const math = parseFloat(clean[5]);
    const reading = parseFloat(clean[6]);
    const writing = parseFloat(clean[7]);
    students.push({
      id: i,
      gender: clean[0],
      ethnicity: clean[1],
      parentEducation: clean[2],
      lunch: clean[3],
      testPrep: clean[4],
      mathScore: math,
      readingScore: reading,
      writingScore: writing,
      finalScore: parseFloat(((math + reading + writing) / 3).toFixed(2)),
    });
  }
  return students;
}

function buildBST(students) {
  const tree = new BST();
  for (const s of students) tree.insert(s);
  return tree;
}

// ============================================================
// Benchmarking
// ============================================================
function benchmark(tree, traversalType, method) {
  const fnMap = {
    "inorder-recursive": () => tree.inorderRecursive(),
    "inorder-iterative": () => tree.inorderIterative(),
    "preorder-recursive": () => tree.preorderRecursive(),
    "preorder-iterative": () => tree.preorderIterative(),
    "postorder-recursive": () => tree.postorderRecursive(),
    "postorder-iterative": () => tree.postorderIterative(),
  };
  const key = `${traversalType}-${method}`;
  const fn = fnMap[key];
  if (!fn) return { time: 0, result: [] };

  const warmup = 3;
  for (let i = 0; i < warmup; i++) fn();

  const iterations = 50;
  const start = performance.now();
  let result;
  for (let i = 0; i < iterations; i++) result = fn();
  const end = performance.now();

  return { time: (end - start) / iterations, result };
}

// ============================================================
// UI Logic
// ============================================================
let chartInstance = null;

function renderStudentTable(students, containerId) {
  const container = document.getElementById(containerId);
  if (!students.length) {
    container.innerHTML = '<p class="empty-msg">Tidak ada data.</p>';
    return;
  }

  const display = students.slice(0, 1000);
  let html = `<p class="table-info">Menampilkan ${display.length} dari ${students.length} data</p>`;
  html += `<div class="table-wrap"><table>
    <thead><tr>
      <th>No</th><th>Gender</th><th>Etnis</th><th>Pendidikan Ortu</th>
      <th>Math</th><th>Reading</th><th>Writing</th><th>Nilai Akhir</th>
    </tr></thead><tbody>`;
  for (const s of display) {
    html += `<tr>
      <td>${s.id}</td><td>${s.gender}</td><td>${s.ethnicity}</td>
      <td>${s.parentEducation}</td>
      <td>${s.mathScore}</td><td>${s.readingScore}</td><td>${s.writingScore}</td>
      <td><strong>${s.finalScore}</strong></td>
    </tr>`;
  }
  html += "</tbody></table></div>";
  container.innerHTML = html;
}

function runComparison() {
  const traversalType = document.getElementById("traversalType").value;
  const inputSizesRaw = document.getElementById("inputSizes").value;
  const sizes = inputSizesRaw
    .split(",")
    .map(s => parseInt(s.trim()))
    .filter(n => !isNaN(n) && n > 0)
    .sort((a, b) => a - b);

  if (!sizes.length) {
    alert("Masukkan ukuran input yang valid (pisahkan dengan koma).");
    return;
  }

  const results = [];
  for (const size of sizes) {
    const subset = allStudents.slice(0, Math.min(size, allStudents.length));
    const tree = buildBST(subset);
    const iterResult = benchmark(tree, traversalType, "iterative");
    const recurResult = benchmark(tree, traversalType, "recursive");
    results.push({
      size: subset.length,
      iterativeTime: iterResult.time,
      recursiveTime: recurResult.time,
    });
  }

  renderResultTable(results, traversalType);
  renderChart(results, traversalType);
  renderTraversalResult(sizes, traversalType);
}

function renderResultTable(results, traversalType) {
  const names = { inorder: "Inorder", preorder: "Preorder", postorder: "Postorder" };
  let html = `<h3>Hasil Perbandingan — ${names[traversalType]} Traversal</h3>`;
  html += `<div class="table-wrap"><table>
    <thead><tr>
      <th>Ukuran Input (n)</th>
      <th>Iteratif (ms)</th>
      <th>Rekursif (ms)</th>
      <th>Selisih (ms)</th>
    </tr></thead><tbody>`;
  for (const r of results) {
    const diff = r.recursiveTime - r.iterativeTime;
    html += `<tr>
      <td>${r.size}</td>
      <td>${r.iterativeTime.toFixed(4)}</td>
      <td>${r.recursiveTime.toFixed(4)}</td>
      <td class="${diff > 0 ? "positive" : "negative"}">${diff > 0 ? "+" : ""}${diff.toFixed(4)}</td>
    </tr>`;
  }
  html += "</tbody></table></div>";
  document.getElementById("resultTable").innerHTML = html;
}

function renderChart(results, traversalType) {
  const names = { inorder: "Inorder", preorder: "Preorder", postorder: "Postorder" };
  const ctx = document.getElementById("chart").getContext("2d");
  if (chartInstance) chartInstance.destroy();

  chartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: results.map(r => r.size),
      datasets: [
        {
          label: `Iteratif (ms)`,
          data: results.map(r => r.iterativeTime),
          borderColor: "#2563eb",
          backgroundColor: "rgba(37,99,235,0.1)",
          fill: true,
          tension: 0.3,
        },
        {
          label: `Rekursif (ms)`,
          data: results.map(r => r.recursiveTime),
          borderColor: "#dc2626",
          backgroundColor: "rgba(220,38,38,0.1)",
          fill: true,
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: `Perbandingan Running Time — ${names[traversalType]} Traversal`,
          font: { size: 16 },
        },
      },
      scales: {
        x: { title: { display: true, text: "Ukuran Input (n)" } },
        y: { title: { display: true, text: "Waktu (ms)" }, beginAtZero: true },
      },
    },
  });

  document.getElementById("chartContainer").style.display = "block";
}

function renderTraversalResult(sizes, traversalType) {
  const largestSize = Math.max(...sizes);
  const subset = allStudents.slice(0, Math.min(largestSize, allStudents.length));
  const tree = buildBST(subset);

  const fnMap = {
    inorder: () => tree.inorderIterative(),
    preorder: () => tree.preorderIterative(),
    postorder: () => tree.postorderIterative(),
  };

  const result = fnMap[traversalType]();
  renderStudentTable(result, "traversalOutput");
}

function runSearch() {
  const low = parseFloat(document.getElementById("searchLow").value);
  const high = parseFloat(document.getElementById("searchHigh").value);
  if (isNaN(low) || isNaN(high)) {
    alert("Masukkan rentang nilai yang valid.");
    return;
  }
  if (!bst) {
    bst = buildBST(allStudents);
  }
  const method = document.getElementById("searchMethod").value;
  const methodLabel = method === "recursive" ? "Rekursif" : "Iteratif";
  const result = bst.searchRange(low, high, method);
  document.getElementById("searchInfo").textContent =
    `Ditemukan ${result.length} mahasiswa dengan nilai akhir antara ${low} - ${high} (metode: ${methodLabel})`;
  renderStudentTable(result, "searchResult");
}

// ============================================================
// Search Range Benchmark
// ============================================================
let searchChartInstance = null;

function benchmarkSearchRange(tree, method, low, high) {
  const fn = method === "recursive"
    ? () => tree.searchRangeRecursive(low, high)
    : () => tree.searchRangeIterative(low, high);

  const warmup = 3;
  for (let i = 0; i < warmup; i++) fn();

  const iterations = 50;
  const start = performance.now();
  let result;
  for (let i = 0; i < iterations; i++) result = fn();
  const end = performance.now();

  return { time: (end - start) / iterations, result };
}

function runSearchBenchmark() {
  const low = parseFloat(document.getElementById("searchBenchLow").value);
  const high = parseFloat(document.getElementById("searchBenchHigh").value);
  const inputSizesRaw = document.getElementById("searchInputSizes").value;
  const sizes = inputSizesRaw
    .split(",")
    .map(s => parseInt(s.trim()))
    .filter(n => !isNaN(n) && n > 0)
    .sort((a, b) => a - b);

  if (!sizes.length || isNaN(low) || isNaN(high)) {
    alert("Masukkan parameter yang valid.");
    return;
  }

  const results = [];
  for (const size of sizes) {
    const subset = allStudents.slice(0, Math.min(size, allStudents.length));
    const tree = buildBST(subset);
    const iterResult = benchmarkSearchRange(tree, "iterative", low, high);
    const recurResult = benchmarkSearchRange(tree, "recursive", low, high);
    results.push({
      size: subset.length,
      iterativeTime: iterResult.time,
      recursiveTime: recurResult.time,
      found: iterResult.result.length,
    });
  }

  renderSearchBenchTable(results, low, high);
  renderSearchChart(results, low, high);
}

function renderSearchBenchTable(results, low, high) {
  let html = `<h3>Hasil Perbandingan — Pencarian Rentang [${low}, ${high}]</h3>`;
  html += `<div class="table-wrap"><table>
    <thead><tr>
      <th>Ukuran Input (n)</th>
      <th>Iteratif (ms)</th>
      <th>Rekursif (ms)</th>
      <th>Selisih (ms)</th>
      <th>Data Ditemukan</th>
    </tr></thead><tbody>`;
  for (const r of results) {
    const diff = r.recursiveTime - r.iterativeTime;
    html += `<tr>
      <td>${r.size}</td>
      <td>${r.iterativeTime.toFixed(4)}</td>
      <td>${r.recursiveTime.toFixed(4)}</td>
      <td class="${diff > 0 ? "positive" : "negative"}">${diff > 0 ? "+" : ""}${diff.toFixed(4)}</td>
      <td>${r.found}</td>
    </tr>`;
  }
  html += "</tbody></table></div>";
  document.getElementById("searchBenchTable").innerHTML = html;
}

function renderSearchChart(results, low, high) {
  const ctx = document.getElementById("searchChart").getContext("2d");
  if (searchChartInstance) searchChartInstance.destroy();

  searchChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: results.map(r => r.size),
      datasets: [
        {
          label: "Iteratif (ms)",
          data: results.map(r => r.iterativeTime),
          borderColor: "#2563eb",
          backgroundColor: "rgba(37,99,235,0.1)",
          fill: true,
          tension: 0.3,
        },
        {
          label: "Rekursif (ms)",
          data: results.map(r => r.recursiveTime),
          borderColor: "#dc2626",
          backgroundColor: "rgba(220,38,38,0.1)",
          fill: true,
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: `Perbandingan Running Time — Pencarian Rentang [${low}, ${high}]`,
          font: { size: 16 },
        },
      },
      scales: {
        x: { title: { display: true, text: "Ukuran Input (n)" } },
        y: { title: { display: true, text: "Waktu (ms)" }, beginAtZero: true },
      },
    },
  });

  document.getElementById("searchChartContainer").style.display = "block";
}

// ============================================================
// Tab navigation
// ============================================================
function switchTab(tabId) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
  document.querySelector(`[data-tab="${tabId}"]`).classList.add("active");
  document.getElementById(tabId).classList.add("active");
}

// ============================================================
// Init
// ============================================================
document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("loading").style.display = "flex";

  allStudents = await loadCSV();
  bst = buildBST(allStudents);

  document.getElementById("totalStudents").textContent = allStudents.length;
  const scores = allStudents.map(s => s.finalScore);
  document.getElementById("avgScore").textContent =
    (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2);
  document.getElementById("minScore").textContent = Math.min(...scores).toFixed(2);
  document.getElementById("maxScore").textContent = Math.max(...scores).toFixed(2);

  renderStudentTable(allStudents, "dataPreview");

  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.getElementById("runBtn").addEventListener("click", runComparison);
  document.getElementById("searchBtn").addEventListener("click", runSearch);
  document.getElementById("runSearchBenchBtn").addEventListener("click", runSearchBenchmark);

  document.getElementById("loading").style.display = "none";
});
