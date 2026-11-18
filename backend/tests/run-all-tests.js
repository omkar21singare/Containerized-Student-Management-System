const { spawnSync } = require('child_process');
const path = require('path');

const testSuites = [
  { name: 'Phase 2: Authentication & RBAC', file: path.join(__dirname, 'auth.test.js') },
  { name: 'Milestone 3.1: Student Module', file: path.join(__dirname, 'students.test.js') },
  { name: 'Milestone 3.2: Teacher Module', file: path.join(__dirname, 'teachers.test.js') },
  { name: 'Milestone 3.3: Admin Module', file: path.join(__dirname, 'admin.test.js') },
  { name: 'Milestone 3.4: Campus Notices Module', file: path.join(__dirname, 'notices.test.js') },
  { name: 'Milestone 3.5: Cross-Module Workflows', file: path.join(__dirname, 'workflows.test.js') },
];

console.log('====================================================');
console.log('🚀 EXECUTING COMPLETE BACKEND AUTOMATED TEST SUITE');
console.log('====================================================\n');

let totalPassedSuites = 0;

for (const suite of testSuites) {
  console.log(`\n▶️ Running ${suite.name} (${path.basename(suite.file)})...`);
  const result = spawnSync('node', [suite.file], { stdio: 'inherit' });

  if (result.status === 0) {
    totalPassedSuites++;
  } else {
    console.error(`\n❌ Suite FAILED: ${suite.name} (exit code ${result.status})`);
    process.exit(result.status || 1);
  }
}

console.log('\n====================================================');
console.log(`🎉 ALL ${totalPassedSuites} / ${testSuites.length} TEST SUITES PASSED SUCCESSFULLY!`);
console.log('====================================================\n');
process.exit(0);
