package com.scheduler.common;

import org.springframework.context.i18n.LocaleContext;
import org.springframework.context.i18n.LocaleContextHolder;

import java.util.Locale;

/** Picks the language of a message for the user from the request's Accept-Language. */
public final class Texts {

    private Texts() {}

    /** English unless the request asks for Serbian. */
    public static boolean serbian() {
        LocaleContext context = LocaleContextHolder.getLocaleContext();
        Locale locale = context == null ? null : context.getLocale();
        return locale != null && locale.getLanguage().equals("sr");
    }

    public static String text(String english, String serbian) {
        return serbian() ? serbian : english;
    }
}
