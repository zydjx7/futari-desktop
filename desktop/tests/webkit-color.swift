import AppKit
import WebKit

// Exercise the prepared desktop painter with the native WebKit WebP decoder.
final class Probe: NSObject, WKNavigationDelegate {
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        let exercise = try! String(contentsOfFile: "desktop/tests/motion-smoke.js", encoding: .utf8)
        let wardrobe = try! String(contentsOfFile: "desktop/tests/wardrobe.js", encoding: .utf8)
        webView.callAsyncJavaScript(wardrobe + "\n" + exercise + "\n" + """
            const {drawFurnishing, loadGoods} = await import('/vendor/stationery.js');
            await loadGoods().decode();
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 256;
            const ctx = canvas.getContext('2d');
            const pixel = (x,y) => [...ctx.getImageData(x,y,1,1).data];
            async function sample(name,x,y) {
                const image = new Image();
                image.src = '/art/' + name + '.webp';
                await image.decode();
                ctx.clearRect(0,0,256,256);
                ctx.drawImage(image,x,y,1,1,0,0,1,1);
                return pixel(0,0);
            }
            for (const [x,y,u,v,r,g,b,alpha] of [
                [145,1512,416,26,218,145,90,230],
                [357,1503,376,44,222,150,93,237],
                [670,1512,415,34,213,140,84,221]
            ]) {
                const head = await sample('caramel',u,v);
                const rim = await sample('accessories',x,y);
                if (head.toString() !== [r,g,b,255].toString() ||
                    rim[3] !== alpha || head.slice(0,3).some((v,i) => Math.abs(v-rim[i]) > 1))
                    throw Error('fur sample ' + JSON.stringify({head,rim}));
            }
            const prop = {name:'xmastree',x:64,y:64,w:128,h:128};
            function draw(light) {
                ctx.clearRect(0,0,256,256);
                drawFurnishing(ctx,null,prop,1,light);
                return [pixel(0,0),pixel(44,128),pixel(128,128)];
            }
            const [corner,edge,middle] = draw('night');
            const [,unlit] = draw('day');
            if (corner[3] || unlit[3] || edge[3] < 2 || edge[3] >= 255 ||
                edge[0] < 180 || edge[1] <= edge[2] || middle[3] < 200)
                throw Error('tree sample ' + JSON.stringify({corner,edge,middle,unlit}));
            const {DesktopPuppet} = await import('/motion-player.js');
            async function image(url) {
                const im = new Image();
                im.crossOrigin = 'anonymous';
                im.src = url;
                await im.decode();
                return im;
            }
            const layout = (await import('/vendor/layout.js')).default;
            const actions = (await import('/vendor/action-layout.js')).default;
            const [atlas, limbs, extensionImage, accessoriesImage] = await Promise.all(
                ['caramel', 'actions', 'wardrobe-actions', 'accessories'].map(key => image('/art/' + key + '.webp'))
            );
            const rabbit = new DesktopPuppet(atlas, layout, { ...actions, image: limbs, extensionImage, accessoriesImage });
            await rabbit.loadMotion(image);
            const result = await checkMovement(rabbit);
            return 'WKWebView sRGB fur, transparent background and warm night glow passed. ' + result + '. ' + await checkWardrobe(rabbit);
            """, arguments: [:], in: nil, in: .page) { result in
                switch result {
                case .success(let value): print(value); exit(0)
                case .failure(let error): print(error as NSError); exit(1)
                }
            }
    }
}

let app = NSApplication.shared
let view = WKWebView(frame: NSRect(x: 0, y: 0, width: 256, height: 256))
let window = NSWindow(contentRect: view.frame, styleMask: .borderless, backing: .buffered, defer: false)
window.isOpaque = false
window.backgroundColor = .clear
view.underPageBackgroundColor = .clear
window.contentView = view
let probe = Probe()
view.navigationDelegate = probe
view.load(URLRequest(url: URL(string: "http://127.0.0.1:18764/art/")!))
DispatchQueue.main.asyncAfter(deadline: .now() + 45) { print("WebKit probe timed out"); exit(1) }
app.run()
