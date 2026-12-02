#include "sound_meter.h"
#include <math.h>

int ft_sound_level(FTMeter *m, double rms, double peak, double now) {
    // Learn only the quiet band. Speech and transients must not raise their own gate.
    if (rms < .008 + m->floor && peak < .10) {
        double dt = m->previous ? now - m->previous : 0.;
        m->floor += (1. - exp(-fmin(dt, .35))) * (fmin(rms, .008) - m->floor);
    }
    if (rms < .005 + m->floor) {
        if (!m->quiet_since) m->quiet_since = now;
        if (now - m->quiet_since >= .35) m->level = 0;
    } else m->quiet_since = 0;
    m->previous = now;
    if (rms < .008 + m->floor) m->voice_since = 0;
    else if (!m->voice_since) m->voice_since = now;
    int loud = rms >= .18 || (peak >= .10 && peak >= 4 * rms);
    int level = loud ? 2 : (m->voice_since && now - m->voice_since >= .09 ? 1 : 0);
    if (level <= m->level || (m->level != 1 && m->last && now - m->last < (loud ? .45 : 2))) return 0;
    m->level = level;
    m->last = now;
    return level;
}
