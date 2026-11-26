import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pluginRoot = path.join(root, 'node_modules', '@capacitor-community', 'speech-recognition');
const packageSwift = path.join(pluginRoot, 'Package.swift');
const pluginSwift = path.join(pluginRoot, 'ios', 'Plugin', 'Plugin.swift');

const packageText = `// swift-tools-version: 5.9
import PackageDescription

// Added for Codemagic/App Store builds. This plugin ships a CocoaPods spec only.
let package = Package(
    name: "CapacitorCommunitySpeechRecognition",
    platforms: [.iOS(.v15)],
    products: [
        .library(
            name: "CapacitorCommunitySpeechRecognition",
            targets: ["CapacitorCommunitySpeechRecognition"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", exact: "8.6.0")
    ],
    targets: [
        .target(
            name: "CapacitorCommunitySpeechRecognition",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm"),
                .product(name: "Cordova", package: "capacitor-swift-pm")
            ],
            path: "ios/Plugin",
            publicHeadersPath: ".",
            linkerSettings: [
                .linkedFramework("Speech"),
                .linkedFramework("AVFoundation")
            ]
        )
    ]
)
`;

await writeFile(packageSwift, packageText);

const swift = await readFile(pluginSwift, 'utf8');
if (!swift.includes('import AVFoundation')) {
  await writeFile(pluginSwift, swift.replace('import Speech', 'import Speech\nimport AVFoundation'));
}

console.log('iOS speech recognition package is ready for Swift Package Manager.');
