#!/bin/bash
# Creates a fresh Expo project and drops the game source into it.
set -e
cd "$(dirname "$0")"
npx create-expo-app@latest ../ArrowsPuzzleApp --template blank
cp -f App.js ../ArrowsPuzzleApp/App.js
cp -r src ../ArrowsPuzzleApp/src
cd ../ArrowsPuzzleApp
npx expo install react-native-svg @react-native-async-storage/async-storage
echo "Done. Run: cd ../ArrowsPuzzleApp && npx expo start"
