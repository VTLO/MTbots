// The iOS engineer: a native SwiftUI app and its Xcode project, no third-party package.
import { TOOLCHAIN as T } from './rules.js';
import { APP_WORDS } from './strings.js';
import { rgb, inkOn, initials, mark } from './icon.js';

export const sw = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\n').replace(/\t/g, '\\t')}"`;
const pb = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
const json = (o) => `${JSON.stringify(o, null, 2)}\n`;

function pbxproj(b) {
  const id = (n) => `58${String(n).padStart(22, '0')}`;
  const settings = (o) => Object.entries(o).map(([k, v]) => `\t\t\t\t${k} = ${v};`).join('\n');
  const config = (n, name, o) => `\t\t${id(n)} = {\n\t\t\tisa = XCBuildConfiguration;\n\t\t\tbuildSettings = {\n${settings(o)}\n\t\t\t};\n\t\t\tname = ${name};\n\t\t};`;
  const base = { ALWAYS_SEARCH_USER_PATHS: 'NO', SDKROOT: 'iphoneos', IPHONEOS_DEPLOYMENT_TARGET: T.iosTarget, SWIFT_VERSION: '5.0', CLANG_ENABLE_MODULES: 'YES', ENABLE_USER_SCRIPT_SANDBOXING: 'YES' };
  const app = {
    ASSETCATALOG_COMPILER_APPICON_NAME: 'AppIcon', ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME: 'AccentColor',
    CODE_SIGN_STYLE: 'Automatic', CURRENT_PROJECT_VERSION: b.build, MARKETING_VERSION: b.version, GENERATE_INFOPLIST_FILE: 'YES',
    INFOPLIST_KEY_CFBundleDisplayName: pb(b.appName), INFOPLIST_KEY_ITSAppUsesNonExemptEncryption: 'NO', INFOPLIST_KEY_UILaunchScreen_Generation: 'YES',
    INFOPLIST_KEY_UISupportedInterfaceOrientations: pb('UIInterfaceOrientationPortrait UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight'),
    PRODUCT_BUNDLE_IDENTIFIER: b.bundleId, PRODUCT_NAME: pb('$(TARGET_NAME)'), TARGETED_DEVICE_FAMILY: '1', SWIFT_EMIT_LOC_STRINGS: 'NO',
  };
  const tests = { BUNDLE_LOADER: pb('$(TEST_HOST)'), TEST_HOST: pb('$(BUILT_PRODUCTS_DIR)/StoreApp.app/$(BUNDLE_EXECUTABLE_FOLDER_PATH)/StoreApp'), GENERATE_INFOPLIST_FILE: 'YES', PRODUCT_BUNDLE_IDENTIFIER: `${b.bundleId}.tests`, PRODUCT_NAME: pb('$(TARGET_NAME)'), CODE_SIGN_STYLE: 'Automatic', TARGETED_DEVICE_FAMILY: '1' };
  const obj = (n, body) => `\t\t${id(n)} = {${body}};`;
  const phase = (n, isa) => obj(n, `isa = ${isa}; buildActionMask = 2147483647; files = (); runOnlyForDeploymentPostprocessing = 0; `);
  const list = (n, a, c) => obj(n, `isa = XCConfigurationList; buildConfigurations = (${id(a)}, ${id(c)}); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; `);
  return `// !$*UTF8*$!
{
\tarchiveVersion = 1;
\tclasses = {};
\tobjectVersion = 77;
\tobjects = {
${[
    obj(1, `isa = PBXProject; attributes = {BuildIndependentTargetsInParallel = 1; LastUpgradeCheck = 2600; TargetAttributes = {${id(3)} = {TestTargetID = ${id(2)};};};}; buildConfigurationList = ${id(20)}; developmentRegion = ${b.lang}; hasScannedForEncodings = 0; knownRegions = (en, fr, Base); mainGroup = ${id(4)}; minimizedProjectReferenceProxies = 1; preferredProjectObjectVersion = 77; productRefGroup = ${id(5)}; projectDirPath = ""; projectRoot = ""; targets = (${id(2)}, ${id(3)}); `),
    obj(2, `isa = PBXNativeTarget; buildConfigurationList = ${id(21)}; buildPhases = (${id(10)}, ${id(11)}, ${id(12)}); buildRules = (); dependencies = (); fileSystemSynchronizedGroups = (${id(6)}); name = StoreApp; productName = StoreApp; productReference = ${id(8)}; productType = "com.apple.product-type.application"; `),
    obj(3, `isa = PBXNativeTarget; buildConfigurationList = ${id(22)}; buildPhases = (${id(13)}, ${id(14)}, ${id(15)}); buildRules = (); dependencies = (${id(16)}); fileSystemSynchronizedGroups = (${id(7)}); name = StoreAppTests; productName = StoreAppTests; productReference = ${id(9)}; productType = "com.apple.product-type.bundle.unit-test"; `),
    obj(4, `isa = PBXGroup; children = (${id(6)}, ${id(7)}, ${id(5)}); sourceTree = "<group>"; `),
    obj(5, `isa = PBXGroup; children = (${id(8)}, ${id(9)}); name = Products; sourceTree = "<group>"; `),
    obj(6, 'isa = PBXFileSystemSynchronizedRootGroup; path = StoreApp; sourceTree = "<group>"; '),
    obj(7, 'isa = PBXFileSystemSynchronizedRootGroup; path = StoreAppTests; sourceTree = "<group>"; '),
    obj(8, 'isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = StoreApp.app; sourceTree = BUILT_PRODUCTS_DIR; '),
    obj(9, 'isa = PBXFileReference; explicitFileType = wrapper.cfbundle; includeInIndex = 0; path = StoreAppTests.xctest; sourceTree = BUILT_PRODUCTS_DIR; '),
    phase(10, 'PBXSourcesBuildPhase'), phase(11, 'PBXFrameworksBuildPhase'), phase(12, 'PBXResourcesBuildPhase'),
    phase(13, 'PBXSourcesBuildPhase'), phase(14, 'PBXFrameworksBuildPhase'), phase(15, 'PBXResourcesBuildPhase'),
    obj(16, `isa = PBXTargetDependency; target = ${id(2)}; targetProxy = ${id(17)}; `),
    obj(17, `isa = PBXContainerItemProxy; containerPortal = ${id(1)}; proxyType = 1; remoteGlobalIDString = ${id(2)}; remoteInfo = StoreApp; `),
    list(20, 30, 31), list(21, 32, 33), list(22, 34, 35),
    config(30, 'Debug', { ...base, ONLY_ACTIVE_ARCH: 'YES', SWIFT_OPTIMIZATION_LEVEL: pb('-Onone'), ENABLE_TESTABILITY: 'YES', DEBUG_INFORMATION_FORMAT: 'dwarf' }),
    config(31, 'Release', { ...base, SWIFT_COMPILATION_MODE: 'wholemodule', DEBUG_INFORMATION_FORMAT: pb('dwarf-with-dsym'), VALIDATE_PRODUCT: 'YES' }),
    config(32, 'Debug', app), config(33, 'Release', app), config(34, 'Debug', tests), config(35, 'Release', tests),
  ].join('\n')}
\t};
\trootObject = ${id(1)};
}
`;
}

const scheme = () => {
  const ref = (n, name, product) => `<BuildableReference BuildableIdentifier="primary" BlueprintIdentifier="58${String(n).padStart(22, '0')}" BuildableName="${product}" BlueprintName="${name}" ReferencedContainer="container:StoreApp.xcodeproj"/>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<Scheme LastUpgradeVersion="2600" version="1.7">
  <BuildAction parallelizeBuildables="YES" buildImplicitDependencies="YES">
    <BuildActionEntries>
      <BuildActionEntry buildForTesting="YES" buildForRunning="YES" buildForProfiling="YES" buildForArchiving="YES" buildForAnalyzing="YES">${ref(2, 'StoreApp', 'StoreApp.app')}</BuildActionEntry>
    </BuildActionEntries>
  </BuildAction>
  <TestAction buildConfiguration="Debug" shouldUseLaunchSchemeArgsEnv="YES">
    <Testables><TestableReference skipped="NO">${ref(3, 'StoreAppTests', 'StoreAppTests.xctest')}</TestableReference></Testables>
  </TestAction>
  <LaunchAction buildConfiguration="Debug" useCustomWorkingDirectory="NO">
    <BuildableProductRunnable runnableDebuggingMode="0">${ref(2, 'StoreApp', 'StoreApp.app')}</BuildableProductRunnable>
  </LaunchAction>
  <ArchiveAction buildConfiguration="Release" revealArchiveInOrganizer="YES"/>
</Scheme>
`;
};

export async function iosProject(b) {
  const w = APP_WORDS[b.lang], color = rgb(b.color), ink = inkOn(color);
  const has = (m) => b.modules.includes(m);
  const f = [];
  const add = (path, data, exec) => f.push({ path, data, exec });
  const colorset = { colors: [{ idiom: 'universal', color: { 'color-space': 'srgb', components: { red: (color[0] / 255).toFixed(3), green: (color[1] / 255).toFixed(3), blue: (color[2] / 255).toFixed(3), alpha: '1.000' } } }], info: { author: 'xcode', version: 1 } };
  const text = initials(b.appName);

  add('StoreApp.xcodeproj/project.pbxproj', pbxproj(b));
  add('StoreApp.xcodeproj/xcshareddata/xcschemes/StoreApp.xcscheme', scheme());
  add('StoreApp/Assets.xcassets/Contents.json', json({ info: { author: 'xcode', version: 1 } }));
  add('StoreApp/Assets.xcassets/AccentColor.colorset/Contents.json', json(colorset));
  add('StoreApp/Assets.xcassets/AppIcon.appiconset/Contents.json', json({ images: [{ filename: 'icon-1024.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }], info: { author: 'xcode', version: 1 } }));
  add('StoreApp/Assets.xcassets/AppIcon.appiconset/icon-1024.png', await mark({ w: 1024, h: 1024, text, ink, bg: color, unit: text.length > 1 ? 64 : 100 }));
  add('StoreApp/PrivacyInfo.xcprivacy', `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>NSPrivacyTracking</key><false/>
  <key>NSPrivacyTrackingDomains</key><array/>
  <key>NSPrivacyCollectedDataTypes</key><array/>
  <key>NSPrivacyAccessedAPITypes</key>
  <array>
    <dict>
      <key>NSPrivacyAccessedAPIType</key><string>NSPrivacyAccessedAPICategoryUserDefaults</string>
      <key>NSPrivacyAccessedAPITypeReasons</key><array><string>CA92.1</string></array>
    </dict>
  </array>
</dict>
</plist>
`);
  add('StoreApp/Content.swift', `// Your business content. Edit these lines to update the app, then raise the build number.
struct Service: Identifiable, Equatable {
    let title: String
    let detail: String
    let price: String
    var id: String { title + detail }
}

struct Question: Identifiable {
    let q: String
    let a: String
    var id: String { q }
}

enum Content {
    static let name = ${sw(b.appName)}
    static let company = ${sw(b.company || b.appName)}
    static let intro = ${sw(b.shortDesc || b.goal)}
    static let about = ${sw(b.description)}
    static let email = ${sw(b.email)}
    static let phone = ${sw(b.phone)}
    static let address = ${sw(b.address)}
    static let website = ${sw(b.website)}
    static let privacyURL = ${sw(b.privacyUrl)}
    static let services: [Service] = [
${b.services.map((s) => `        Service(title: ${sw(s.title)}, detail: ${sw(s.detail)}, price: ${sw(s.price)}),`).join('\n')}
    ]
    static let faq: [Question] = [
${has('faq') ? b.faq.map((s) => `        Question(q: ${sw(s.q)}, a: ${sw(s.a)}),`).join('\n') : ''}
    ]
    static let tasks: [String] = [
${b.tasks.map((t) => `        ${sw(t)},`).join('\n')}
    ]
}

enum Words {
${Object.entries(w).map(([k, v]) => `    static let ${k} = ${sw(v)}`).join('\n')}
}
`);
  add('StoreApp/Logic.swift', `import Foundation

// Plain Swift, covered by the unit tests.
enum Logic {
    private static func fold(_ s: String) -> String {
        s.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: nil)
    }

    static func search(_ all: [Service], query: String, favourites: Set<String>, onlyFavourites: Bool) -> [Service] {
        let q = fold(query.trimmingCharacters(in: .whitespacesAndNewlines))
        return all.filter { service in
            (!onlyFavourites || favourites.contains(service.title)) && (q.isEmpty || fold(service.title + " " + service.detail).contains(q))
        }
    }

    static func canSend(name: String, need: String) -> Bool {
        !name.trimmingCharacters(in: .whitespaces).isEmpty && !need.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    static func requestBody(name: String, service: String, need: String, wanted: String) -> String {
        [need, service, wanted, name].map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.filter { !$0.isEmpty }.joined(separator: "\\n\\n")
    }

    static func mail(to: String, subject: String, body: String) -> URL? {
        var parts = URLComponents()
        parts.scheme = "mailto"
        parts.path = to
        parts.queryItems = [URLQueryItem(name: "subject", value: subject), URLQueryItem(name: "body", value: body)]
        return parts.url
    }
}
`);
  const tab = { catalogue: ['CatalogueView()', 'list.bullet'], request: ['RequestView()', 'envelope'], planner: ['PlannerView()', 'checklist'] };
  add('StoreApp/StoreApp.swift', `import SwiftUI

@main
struct StoreApp: App {
    var body: some Scene {
        WindowGroup { RootView() }
    }
}

struct RootView: View {
    var body: some View {
        TabView {
            HomeView().tabItem { Label(Words.home, systemImage: "house") }
${['catalogue', 'request', 'planner'].filter(has).map((t) => `            ${tab[t][0]}.tabItem { Label(Words.${t}, systemImage: "${tab[t][1]}") }`).join('\n')}
            InfoView().tabItem { Label(Words.info, systemImage: "info.circle") }
        }
    }
}
`);
  add('StoreApp/Views.swift', `import SwiftUI

struct HomeView: View {
    var body: some View {
        NavigationStack {
            List {
                Section {
                    Text(Content.intro).font(.headline)
                    Text(Content.about)
                }
            }
            .navigationTitle(Content.name)
        }
    }
}

struct CatalogueView: View {
    @AppStorage("favourites") private var stored = ""
    @State private var query = ""
    @State private var onlyFavourites = false

    private var favourites: Set<String> { Set(stored.split(separator: "\\n").map(String.init)) }

    var body: some View {
        NavigationStack {
            List {
                Toggle(Words.favourites, isOn: $onlyFavourites)
                let found = Logic.search(Content.services, query: query, favourites: favourites, onlyFavourites: onlyFavourites)
                if found.isEmpty { Text(Words.empty) }
                ForEach(found) { service in
                    HStack {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(service.title).font(.headline)
                            Text(service.detail)
                            Text(service.price).foregroundStyle(Color.accentColor)
                        }
                        Spacer()
                        Button {
                            var next = favourites
                            if next.remove(service.title) == nil { next.insert(service.title) }
                            stored = next.sorted().joined(separator: "\\n")
                        } label: {
                            Image(systemName: favourites.contains(service.title) ? "star.fill" : "star")
                        }
                        .buttonStyle(.borderless)
                        .accessibilityLabel(favourites.contains(service.title) ? Words.delFav : Words.addFav)
                    }
                }
            }
            .searchable(text: $query, prompt: Words.search)
            .navigationTitle(Words.catalogue)
        }
    }
}

struct RequestView: View {
    @Environment(\\.openURL) private var openURL
    @State private var name = ""
    @State private var service = ""
    @State private var need = ""
    @State private var wanted = ""
    @State private var problem = ""

    var body: some View {
        NavigationStack {
            Form {
                TextField(Words.yourName, text: $name)
                if !Content.services.isEmpty {
                    Picker(Words.about, selection: $service) {
                        Text("—").tag("")
                        ForEach(Content.services) { Text($0.title).tag($0.title) }
                        Text(Words.other).tag(Words.other)
                    }
                }
                TextField(Words.what, text: $need, axis: .vertical).lineLimit(3...8)
                TextField(Words.when, text: $wanted)
                if !problem.isEmpty { Text(problem).foregroundStyle(.red) }
                Button(Words.send) { send() }
            }
            .navigationTitle(Words.request)
        }
    }

    private func send() {
        guard Logic.canSend(name: name, need: need) else { problem = Words.needName; return }
        problem = ""
        let body = Logic.requestBody(name: name, service: service, need: need, wanted: wanted)
        guard let url = Logic.mail(to: Content.email, subject: Content.name + " - " + name, body: body) else { return }
        openURL(url) { accepted in
            if !accepted { problem = Words.noMail + " " + Content.email }
        }
    }
}

struct Item: Codable, Identifiable {
    var id = UUID()
    var title: String
    var done = false
}

struct PlannerView: View {
    @AppStorage("tasks") private var stored = Data()
    @State private var items: [Item] = []
    @State private var draft = ""

    var body: some View {
        NavigationStack {
            List {
                HStack {
                    TextField(Words.newItem, text: $draft).onSubmit(add)
                    Button(Words.add, action: add).buttonStyle(.borderless)
                }
                if items.isEmpty { Text(Words.empty) }
                ForEach($items) { $item in
                    Toggle(item.title, isOn: $item.done)
                }
                .onDelete { items.remove(atOffsets: $0) }
            }
            .navigationTitle(Words.planner)
            .toolbar { EditButton() }
            .onAppear {
                items = (try? JSONDecoder().decode([Item].self, from: stored)) ?? Content.tasks.map { Item(title: $0) }
            }
            .onChange(of: items.map { "\\($0.id)\\($0.done)" }) { _ in
                stored = (try? JSONEncoder().encode(items)) ?? Data()
            }
        }
    }

    private func add() {
        let title = draft.trimmingCharacters(in: .whitespaces)
        if !title.isEmpty { items.append(Item(title: title)); draft = "" }
    }
}

struct InfoView: View {
    var body: some View {
        NavigationStack {
            List {
                Section(Words.contact) {
                    Text(Content.company).font(.headline)
                    if !Content.address.isEmpty, let url = maps { Link(Content.address, destination: url) }
                    if !Content.phone.isEmpty, let url = URL(string: "tel:" + Content.phone.filter { "+0123456789".contains($0) }) {
                        Link(Words.call + " " + Content.phone, destination: url)
                    }
                    if let url = URL(string: "mailto:" + Content.email) { Link(Words.mail, destination: url) }
                    if Content.website.hasPrefix("https://"), let url = URL(string: Content.website) { Link(Words.site, destination: url) }
                }
                if !Content.faq.isEmpty {
                    Section(Words.faq) {
                        ForEach(Content.faq) { item in
                            DisclosureGroup(item.q) { Text(item.a) }
                        }
                    }
                }
                Section(Words.privacy) {
                    Text(Words.privacyText)
                    if Content.privacyURL.hasPrefix("https://"), let url = URL(string: Content.privacyURL) { Link(Words.policy, destination: url) }
                }
            }
            .navigationTitle(Words.info)
        }
    }

    private var maps: URL? {
        var parts = URLComponents(string: "https://maps.apple.com/")
        parts?.queryItems = [URLQueryItem(name: "q", value: Content.address)]
        return parts?.url
    }
}
`);
  add('StoreAppTests/LogicTests.swift', `import XCTest
@testable import StoreApp

final class LogicTests: XCTestCase {
    private let list = [Service(title: "Révision", detail: "freins", price: "1"), Service(title: "Pneu", detail: "chambre", price: "2")]

    func testSearchIgnoresAccentsAndCase() {
        XCTAssertEqual(Logic.search(list, query: "REVISION", favourites: [], onlyFavourites: false), [list[0]])
    }

    func testFavouritesFilter() {
        XCTAssertEqual(Logic.search(list, query: "", favourites: ["Pneu"], onlyFavourites: true), [list[1]])
    }

    func testRequest() {
        XCTAssertFalse(Logic.canSend(name: "", need: "x"))
        XCTAssertEqual(Logic.requestBody(name: "a", service: "", need: "b", wanted: " "), "b\\n\\na")
        XCTAssertEqual(Logic.mail(to: "a@b.fr", subject: "x y", body: "z")?.scheme, "mailto")
    }
}
`);
  add('ExportOptions.plist', `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>export</string>
  <key>signingStyle</key><string>automatic</string>
</dict>
</plist>
`);
  add('test.sh', `#!/bin/sh
# On a Mac with Xcode ${T.xcode} or later: builds and runs the unit tests on a simulator.
set -e
cd "$(dirname "$0")"
SIM=$(xcrun simctl list devices available | grep -m1 -E '^ +iPhone' | grep -oE '[0-9A-F-]{36}')
xcodebuild test -project StoreApp.xcodeproj -scheme StoreApp -destination "id=$SIM" CODE_SIGNING_ALLOWED=NO
`, true);
  add('archive.sh', `#!/bin/sh
# Makes the file you upload to App Store Connect. TEAM is your Apple team ID (developer.apple.com, Membership).
set -e
cd "$(dirname "$0")"
: "\${TEAM:?run as: TEAM=XXXXXXXXXX ./archive.sh}"
xcodebuild archive -project StoreApp.xcodeproj -scheme StoreApp -destination 'generic/platform=iOS' -archivePath build/StoreApp.xcarchive DEVELOPMENT_TEAM="$TEAM" -allowProvisioningUpdates
xcodebuild -exportArchive -archivePath build/StoreApp.xcarchive -exportOptionsPlist ExportOptions.plist -exportPath build/export -allowProvisioningUpdates
echo "Upload build/export with Xcode Organizer or the Transporter app."
`, true);
  add('.gitignore', 'build/\nxcuserdata/\n');
  return f;
}
