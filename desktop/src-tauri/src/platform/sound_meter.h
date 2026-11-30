#include <math.h>

// RMS measures sustained sound; peak preserves short transients such as claps.
typedef struct { double quiet_since, voice_since, last; int level; } FTMeter;
static int ft_sound_level(FTMeter *m, double rms, double peak, double now) {
    if (rms < .005) {
        if (!m->quiet_since) m->quiet_since = now;
        if (now - m->quiet_since >= .35) m->level = 0;
    } else m->quiet_since = 0;
    if (rms < .008) m->voice_since = 0;
    else if (!m->voice_since) m->voice_since = now;
    int loud = rms >= .18 || (peak >= .10 && peak >= 4 * rms);
    int level = loud ? 2 : (m->voice_since && now - m->voice_since >= .09 ? 1 : 0);
    if (level <= m->level || (m->level != 1 && m->last && now - m->last < (loud ? .45 : 2))) return 0;
    m->level = level;
    m->last = now;
    return level;
}
