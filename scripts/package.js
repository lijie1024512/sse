const fs = require('fs-extra');
const archiver = require('archiver');
const path = require('path');

const packageJson = require('../package.json');
const manifestJson = require('../manifest.json');

const version = manifestJson.version || packageJson.version;
const outputDir = path.join(__dirname, '../release');
const outputFile = `sse-李小胖-v${version}.zip`;
const extractDir = path.join(outputDir, `sse-李小胖-v${version}`);

console.log(`📦 开始打包扩展 v${version}...`);

// 清理并创建输出目录
fs.removeSync(outputDir);
fs.ensureDirSync(outputDir);

// 需要包含的文件和目录
const filesToInclude = [
  'manifest.json',
  'popup.html',
  'viewer.html',
  'dist',
  'icons',
  // 'README.md'
];

// 检查必需文件
console.log('✅ 检查必需文件...');
filesToInclude.forEach(file => {
  const filePath = path.join(__dirname, '..', file);
  if (!fs.existsSync(filePath)) {
    console.error(`❌ 缺少文件: ${file}`);
    process.exit(1);
  }
});

// 创建压缩文件
const output = fs.createWriteStream(path.join(outputDir, outputFile));
const archive = archiver('zip', { zlib: { level: 9 } });

output.on('close', () => {
  const size = (archive.pointer() / 1024 / 1024).toFixed(2);
  console.log(`\n🎉 打包完成！`);
  console.log(`📄 文件: ${outputFile}`);
  console.log(`📦 大小: ${size} MB`);
  console.log(`📁 位置: ${path.join(outputDir, outputFile)}`);
  
  // 自动解压
  console.log(`\n📂 开始解压...`);
  const zipPath = path.join(outputDir, outputFile);
  let extracted = false;
  
  // 确保解压目录存在
  fs.ensureDirSync(extractDir);
  
  // 方法1: 尝试使用系统命令解压（无需额外依赖）
  try {
    const { execSync } = require('child_process');
    if (process.platform === 'win32') {
      // Windows 使用 PowerShell 解压到指定目录
      // 转义路径中的单引号和反斜杠
      const escapedZipPath = zipPath.replace(/'/g, "''").replace(/\\/g, '/');
      const escapedExtractDir = extractDir.replace(/'/g, "''").replace(/\\/g, '/');
      execSync(`powershell -Command "Expand-Archive -Path '${escapedZipPath}' -DestinationPath '${escapedExtractDir}' -Force"`, { stdio: 'pipe' });
      extracted = true;
    } else {
      // Linux/Mac 使用 unzip 解压到指定目录
      execSync(`unzip -o '${zipPath}' -d '${extractDir}'`, { stdio: 'pipe' });
      extracted = true;
    }
  } catch (error) {
    // 系统命令失败，尝试使用 adm-zip
    try {
      const AdmZip = require('adm-zip');
      const zip = new AdmZip(zipPath);
      zip.extractAllTo(extractDir, true);
      extracted = true;
    } catch (e) {
      console.error('❌ 解压失败:', error.message || e.message);
      console.log('💡 提示: 可以手动解压压缩包，或安装 adm-zip: npm install --save-dev adm-zip');
      extracted = false;
    }
  }
  
  if (extracted) {
    console.log(`✅ 解压完成！`);
    console.log(`📁 解压位置: ${extractDir}`);
  }
  
  console.log(`\n下一步:`);
  console.log(`1. 检查 icons 文件夹中的图标`);
  console.log(`2. 访问 Chrome Web Store Developer Dashboard`);
  console.log(`3. 上传 ${outputFile}`);
  console.log(`4. 填写商店信息并提交审核`);
});

archive.on('warning', (err) => {
  if (err.code === 'ENOENT') {
    console.warn('⚠️  警告:', err);
  } else {
    throw err;
  }
});

archive.on('error', (err) => {
  console.error('❌ 打包失败:', err);
  throw err;
});

archive.pipe(output);

// 添加文件
console.log('\n📝 添加文件到压缩包...');
filesToInclude.forEach(file => {
  const filePath = path.join(__dirname, '..', file);
  if (fs.statSync(filePath).isDirectory()) {
    console.log(`  📁 ${file}/`);
    archive.directory(filePath, file);
  } else {
    console.log(`  📄 ${file}`);
    archive.file(filePath, { name: file });
  }
});

archive.finalize();

