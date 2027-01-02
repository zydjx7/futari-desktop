// A normal opaque foreground document, and a separate window-order probe.
#import <AppKit/AppKit.h>
#include <signal.h>
static volatile sig_atomic_t moving;
static void toggle(int sig) { moving = sig == SIGUSR1; }

static int inspect(int app, int doc) {
    NSArray *list = CFBridgingRelease(CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly,0));
    CGRect screen=CGDisplayBounds(CGMainDisplayID());
    int i=0;
    printf("{\"width\":%.0f,\"height\":%.0f,\"front\":%d,\"windows\":[",
        screen.size.width,screen.size.height,
        NSWorkspace.sharedWorkspace.frontmostApplication.processIdentifier==doc);
    for (NSDictionary *w in list) {
        int pid=[w[@"kCGWindowOwnerPID"] intValue];
        if (pid!=app && pid!=doc) continue;
        CGRect b;
        if (!CGRectMakeWithDictionaryRepresentation((__bridge CFDictionaryRef)w[@"kCGWindowBounds"],&b)) continue;
        if (!CGRectContainsRect(CGRectInset(b,-1,-1),screen)) continue;
        printf("%s[\"%s\",%d,%d]",i++?",":"",pid==doc?"doc":"app",
          [w[@"kCGWindowLayer"] intValue],[w[@"kCGWindowNumber"] intValue]);
    }
    puts("]}");
    return 0;
}
@interface PageWindow : NSWindow
@end
@implementation PageWindow
- (BOOL)canBecomeKeyWindow { return YES; }
@end
int main(int argc, char **argv) {
    @autoreleasepool {
        if (!getenv("GITHUB_ACTIONS")) return 1;
        if (argc==3) return inspect(atoi(argv[1]),atoi(argv[2]));
        [NSApplication sharedApplication];
        [NSApp setActivationPolicy:NSApplicationActivationPolicyRegular];
        NSRect screen=NSScreen.mainScreen.frame;
        PageWindow *w=[[PageWindow alloc] initWithContentRect:screen styleMask:NSWindowStyleMaskBorderless
                              backing:NSBackingStoreBuffered defer:NO];
        w.opaque=YES; w.level=NSNormalWindowLevel; w.hasShadow=NO;
        NSScrollView *sv=[[NSScrollView alloc] initWithFrame:NSMakeRect(0,0,screen.size.width,screen.size.height)];
        NSTextView *text=[[NSTextView alloc] initWithFrame:NSMakeRect(0,0,screen.size.width,50000)];
        text.editable=NO; text.selectable=NO; text.font=[NSFont systemFontOfSize:16];
        NSMutableString *lines=[NSMutableString new];
        for (int i=0;i<1500;i++) [lines appendFormat:@"  %04d       Sample document     |     Design review, open questions and meeting notes.\n",i];
        text.string=lines;
        sv.documentView=text; w.contentView=sv;
        [w makeKeyAndOrderFront:nil]; [NSApp activateIgnoringOtherApps:YES];
        signal(SIGUSR1,toggle); signal(SIGUSR2,toggle);
        __block int step=0;
        __block NSTimeInterval started=0;
        [NSTimer scheduledTimerWithTimeInterval:0.05 repeats:YES block:^(NSTimer *t) {
            if (!moving && !step) return;
            NSTimeInterval now=NSProcessInfo.processInfo.systemUptime;
            if (!step) started=now;
            // Keep every step. Advance 30 points a quarter second for 24 seconds.
            if (moving && (step>=96 || now-started < step*0.25)) return;
            step = moving ? step+1 : 0;
            [sv.contentView scrollToPoint:NSMakePoint(0,step*30)];
            [sv reflectScrolledClipView:sv.contentView];
            if(step && step%24==0) {
                printf("SCROLL %d %.1f %.3f\n",step,sv.contentView.bounds.origin.y,now-started);
                fflush(stdout);
            }
        }];
        [NSApp run];
    }
    return 0;
}
