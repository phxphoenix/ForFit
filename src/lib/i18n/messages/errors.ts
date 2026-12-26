import type { Locale } from "@/lib/i18n/config";

export const PL_TO_EN_ERRORS: Record<string, string> = {
  // Default AppHttpError & transport messages
  "Wymagane jest zalogowanie się.": "Authentication is required.",
  "Brak uprawnień do wykonania tej operacji.":
    "You do not have permission to perform this action.",
  "Nie znaleziono żądanego zasobu.": "The requested resource was not found.",
  "Zasób o podanych danych już istnieje.":
    "A resource with these details already exists.",
  "Sprawdź poprawność wprowadzonych danych.": "Please check the entered data.",
  "Nieprawidłowy format danych JSON.": "Invalid JSON payload format.",
  "Wystąpił nieoczekiwany błąd serwera. Spróbuj ponownie za chwilę.":
    "An unexpected server error occurred. Please try again in a moment.",
  "Baza danych jest chwilowo niedostępna.":
    "The database is temporarily unavailable.",

  // Locale
  "Wybierz obsługiwany język (pl lub en).":
    "Please choose a supported language (pl or en).",

  // Auth & accounts
  "Podaj adres e-mail.": "Enter an email address.",
  "Podaj poprawny adres e-mail.": "Enter a valid email address.",
  "Adres e-mail jest zbyt długi.": "Email address is too long.",
  "Podaj hasło.": "Enter a password.",
  "Hasło jest zbyt długie.": "Password is too long.",
  "Hasło musi mieć co najmniej 8 znaków.":
    "Password must be at least 8 characters long.",
  "Hasło nie może przekraczać 128 znaków.":
    "Password must not exceed 128 characters.",
  "Podaj imię lub nazwę.": "Enter a name.",
  "Imię musi mieć co najmniej 2 znaki.":
    "Name must be at least 2 characters long.",
  "Imię nie może przekraczać 60 znaków.":
    "Name must not exceed 60 characters.",
  "Konto z tym adresem e-mail już istnieje.":
    "An account with this email address already exists.",
  "Nieprawidłowy adres e-mail lub hasło.": "Invalid email address or password.",

  // Dates, time & URLs
  "Podaj godzinę w formacie HH:MM.": "Enter a time in HH:MM format.",
  "Podaj godzinę w formacie HH:MM (np. 22:00).":
    "Enter a time in HH:MM format (e.g., 22:00).",
  "Podaj datę.": "Enter a date.",
  "Podaj poprawną datę w formacie RRRR-MM-DD.":
    "Enter a valid date in YYYY-MM-DD format.",
  "Podaj strefę czasową.": "Enter a time zone.",
  "Strefa czasowa nie może być pusta.": "Time zone cannot be empty.",
  "Nieprawidłowa strefa czasowa IANA (np. Europe/Warsaw).":
    "Invalid IANA time zone (e.g., Europe/Warsaw).",
  "Podaj poprawny adres URL wideo.": "Enter a valid video URL.",
  "Adres wideo musi zaczynać się od http:// lub https://.":
    "Video URL must start with http:// or https://.",
  "Podaj znacznik czasu.": "Provide a timestamp.",

  // Settings
  "Podaj liczbę treningów w tygodniu.": "Enter weekly training sessions.",
  "Liczba treningów musi być liczbą całkowitą.":
    "Weekly sessions must be a whole number.",
  "Wybierz co najmniej 1 dzień treningowy w tygodniu.":
    "Choose at least 1 training day per week.",
  "Maksymalnie 6 treningów w tygodniu — zostaw co najmniej 1 dzień na regenerację.":
    "Maximum 6 sessions per week — leave at least 1 day for recovery.",
  "Podaj dzienny cel wody w ml.": "Enter a daily water goal in ml.",
  "Cel wody musi być liczbą całkowitą.":
    "Water goal must be a whole number.",
  "Minimalny cel nawodnienia to 500 ml.": "Minimum hydration goal is 500 ml.",
  "Maksymalny cel nawodnienia to 8000 ml.":
    "Maximum hydration goal is 8000 ml.",
  "Podaj dzienny cel białka w gramach.": "Enter a daily protein goal in grams.",
  "Cel białka musi być liczbą całkowitą.":
    "Protein goal must be a whole number.",
  "Minimalny cel białka to 20 g.": "Minimum protein goal is 20 g.",
  "Maksymalny cel białka to 400 g.": "Maximum protein goal is 400 g.",
  "Przekaż co najmniej jedno ustawienie do aktualizacji.":
    "Provide at least one setting to update.",

  // Exercises & search
  "Wybierz ćwiczenie.": "Select an exercise.",
  "Podaj identyfikator ćwiczenia.": "Provide an exercise ID.",
  "Nieprawidłowy identyfikator ćwiczenia.": "Invalid exercise ID.",
  "Nieprawidłowy parametr identyfikatora ćwiczenia.":
    "Invalid exercise ID parameter.",
  "Podaj co najmniej jeden identyfikator ćwiczenia.":
    "Provide at least one exercise ID.",
  "Podaj poprawną listę identyfikatorów ćwiczeń.":
    "Provide a valid list of exercise IDs.",
  "Podaj poprawne ID ćwiczenia do zamiany.":
    "Provide a valid exercise ID to swap.",
  "Nieprawidłowe parametry filtrowania ćwiczeń.":
    "Invalid exercise filter parameters.",
  "Fraza wyszukiwania może mieć maksymalnie 120 znaków.":
    "Search query must not exceed 120 characters.",
  "Jednorazowo można pobrać historię maksymalnie 50 ćwiczeń.":
    "History can be fetched for at most 50 exercises at once.",
  "Nie znaleziono jednego z wybranych ćwiczeń.":
    "One of the selected exercises was not found.",
  "Nie znaleziono wybranego ćwiczenia.": "The selected exercise was not found.",
  "Brak uprawnień do wybranego ćwiczenia.":
    "You do not have permission to access the selected exercise.",

  // Workouts, sets & templates
  "Numer serii musi być liczbą całkowitą.": "Set number must be a whole number.",
  "Numer serii musi wynosić co najmniej 1.": "Set number must be at least 1.",
  "Liczba serii musi być liczbą całkowitą.": "Set count must be a whole number.",
  "Minimalna liczba serii to 1.": "Minimum number of sets is 1.",
  "Maksymalna liczba serii to 20.": "Maximum number of sets is 20.",
  "Maksymalna liczba serii w jednej sesji to 300.":
    "Maximum number of sets in one session is 300.",
  "Podaj docelową liczbę serii.": "Enter target set count.",
  "Liczba powtórzeń musi być liczbą całkowitą.":
    "Reps must be a whole number.",
  "Liczba powtórzeń musi być większa od 0.": "Reps must be greater than 0.",
  "Maksymalna liczba powtórzeń w serii to 500.":
    "Maximum reps per set is 500.",
  "Ciężar nie może być ujemny.": "Weight cannot be negative.",
  "Ciężar nie może przekraczać 1000 kg.": "Weight must not exceed 1000 kg.",
  "Czas przerwy musi być liczbą całkowitą.":
    "Rest time must be a whole number.",
  "Podaj czas przerwy w sekundach.": "Enter rest time in seconds.",
  "Minimalna przerwa to 10 sekund.": "Minimum rest time is 10 seconds.",
  "Maksymalna przerwa to 600 sekund.": "Maximum rest time is 600 seconds.",
  "Czas trwania musi być liczbą całkowitą w sekundach.":
    "Duration must be a whole number in seconds.",
  "Czas trwania musi być liczbą całkowitą.": "Duration must be a whole number.",
  "Czas trwania musi być liczbą.": "Duration must be a number.",
  "Czas trwania musi być większy od 0 sekund.":
    "Duration must be greater than 0 seconds.",
  "Czas trwania musi wynosić co najmniej 1 sekundę.":
    "Duration must be at least 1 second.",
  "Czas trwania nie może być ujemny.": "Duration cannot be negative.",
  "Czas trwania nie może przekraczać 2 godzin.":
    "Duration must not exceed 2 hours.",
  "Czas trwania nie może przekraczać 24 godzin.":
    "Duration must not exceed 24 hours.",
  "Dystans nie może być ujemny.": "Distance cannot be negative.",
  "Dystans nie może przekraczać 200 000 m.":
    "Distance must not exceed 200,000 m.",
  "Dla ćwiczenia siłowego podaj co najmniej 1 powtórzenie.":
    "For strength exercises, enter at least 1 rep.",
  "Dla ćwiczenia siłowego podaj ciężar (>= 0 kg).":
    "For strength exercises, enter a weight (>= 0 kg).",
  "Dla ćwiczenia z masą ciała podaj co najmniej 1 powtórzenie.":
    "For bodyweight exercises, enter at least 1 rep.",
  "Dla ćwiczenia na czas podaj czas trwania większy od 0 s.":
    "For timed exercises, enter a duration greater than 0 s.",
  "Dla ćwiczenia cardio podaj czas trwania większy od 0 s.":
    "For cardio exercises, enter a duration greater than 0 s.",
  "Kolejność musi być liczbą całkowitą.": "Order must be a whole number.",
  "Kolejność musi wynosić co najmniej 1.": "Order must be at least 1.",
  "Liczba zamian musi być liczbą całkowitą.":
    "Swap count must be a whole number.",
  "Liczba zamian nie może być ujemna.": "Swap count cannot be negative.",
  "Maksymalna liczba zamian w jednej sesji to 100.":
    "Maximum swaps per session is 100.",
  "Dodaj co najmniej jedno ćwiczenie do planu.":
    "Add at least one exercise to the template.",
  "Dodaj ćwiczenia do planu.": "Add exercises to the template.",
  "Plan może zawierać maksymalnie 30 ćwiczeń.":
    "A template can contain at most 30 exercises.",
  "Dodaj co najmniej jedną serię przed zapisaniem treningu.":
    "Add at least one set before saving the workout.",
  "Dodaj co najmniej jedną serię.": "Add at least one set.",
  "Ukończ co najmniej jedną serię przed zapisaniem treningu.":
    "Complete at least one set before saving the workout.",
  "Nazwa planu może mieć maksymalnie 80 znaków.":
    "Template name must not exceed 80 characters.",
  "Nazwa planu musi mieć co najmniej 2 znaki.":
    "Template name must be at least 2 characters long.",
  "Podaj nazwę planu treningowego.": "Enter a workout template name.",
  "Opis planu może mieć maksymalnie 240 znaków.":
    "Template description must not exceed 240 characters.",
  "Nazwa treningu może mieć maksymalnie 100 znaków.":
    "Workout title must not exceed 100 characters.",
  "Nazwa treningu musi mieć co najmniej 2 znaki.":
    "Workout title must be at least 2 characters long.",
  "Podaj nazwę treningu.": "Enter a workout title.",
  "Podaj szacowany czas treningu.": "Enter estimated workout duration.",
  "Szacowany czas musi być liczbą całkowitą.":
    "Estimated duration must be a whole number.",
  "Szacowany czas musi wynosić co najmniej 5 minut.":
    "Estimated duration must be at least 5 minutes.",
  "Szacowany czas może wynosić maksymalnie 240 minut.":
    "Estimated duration must not exceed 240 minutes.",
  "Przekaż co najmniej jedno pole planu do aktualizacji.":
    "Provide at least one template field to update.",
  "Sprawdź poprawność danych planu treningowego.":
    "Please check the workout template data.",
  "Sprawdź poprawność zapisanych serii treningowych.":
    "Please check the recorded workout sets.",
  "Podaj identyfikator planu treningowego.": "Provide a workout template ID.",
  "Nieprawidłowy identyfikator planu treningowego.":
    "Invalid workout template ID.",
  "Podaj identyfikator sesji treningowej.": "Provide a workout session ID.",
  "Identyfikator sesji jest zbyt długi.": "Session ID is too long.",
  "Nie udało się odczytać utworzonego planu.":
    "Failed to load the created template.",
  "Nie znaleziono planu treningowego.": "Workout template not found.",
  "Nie znaleziono wybranego planu treningowego.":
    "The selected workout template was not found.",
  "Nie znaleziono sesji treningowej.": "Workout session not found.",
  "Brak uprawnień do edycji tego planu treningowego.":
    "You do not have permission to edit this workout template.",
  "Brak uprawnień do usunięcia tego planu treningowego.":
    "You do not have permission to delete this workout template.",
  "Brak uprawnień do usunięcia tej sesji treningowej.":
    "You do not have permission to delete this workout session.",
  "Brak uprawnień do użycia tego planu treningowego.":
    "You do not have permission to use this workout template.",
  "Nie masz uprawnień do przypisania tego planu treningowego.":
    "You do not have permission to assign this workout template.",

  // Rescue routines
  "Wybierz sesję ratunkową.": "Select a rescue routine.",
  "Nie znaleziono wybranej sesji ratunkowej.":
    "The selected rescue routine was not found.",
  "Sprawdź poprawność danych sesji ratunkowej.":
    "Please check the rescue session data.",

  // Body metrics & progress
  "Masa ciała musi być większa od 0 kg.":
    "Body weight must be greater than 0 kg.",
  "Masa ciała nie może przekraczać 400 kg.":
    "Body weight must not exceed 400 kg.",
  "Obwód musi być większy od 0 cm.": "Measurement must be greater than 0 cm.",
  "Obwód nie może przekraczać 300 cm.": "Measurement must not exceed 300 cm.",
  "Podaj co najmniej jeden pomiar ciała (np. masę ciała lub obwód).":
    "Enter at least one body measurement (e.g., weight or circumference).",
  "Sprawdź poprawność wprowadzonych pomiarów ciała.":
    "Please check the entered body measurements.",
  "Podaj identyfikator pomiaru do usunięcia.":
    "Provide a measurement ID to delete.",
  "Nie znaleziono wpisu pomiaru ciała.": "Body measurement entry not found.",
  "Brak uprawnień do usunięcia tego pomiaru.":
    "You do not have permission to delete this measurement.",

  // Nutrition & hydration
  "Ilość wody musi być liczbą całkowitą w ml.":
    "Water amount must be a whole number in ml.",
  "Ilość wody nie może być ujemna.": "Water amount cannot be negative.",
  "Jednorazowy wpis wody nie może przekraczać 5000 ml.":
    "A single water entry must not exceed 5000 ml.",
  "Kalorie muszą być liczbą całkowitą.": "Calories must be a whole number.",
  "Kalorie nie mogą być ujemne.": "Calories cannot be negative.",
  "Kalorie nie mogą przekraczać 15 000 kcal.":
    "Calories must not exceed 15,000 kcal.",
  "Białko nie może być ujemne.": "Protein cannot be negative.",
  "Białko nie może przekraczać 1000 g.": "Protein must not exceed 1000 g.",
  "Węglowodany nie mogą być ujemne.": "Carbohydrates cannot be negative.",
  "Węglowodany nie mogą przekraczać 1000 g.":
    "Carbohydrates must not exceed 1000 g.",
  "Tłuszcze nie mogą być ujemne.": "Fat cannot be negative.",
  "Tłuszcze nie mogą przekraczać 1000 g.": "Fat must not exceed 1000 g.",
  "Notatka może mieć maksymalnie 200 znaków.":
    "Note must not exceed 200 characters.",
  "Notatka może mieć maksymalnie 500 znaków.":
    "Note must not exceed 500 characters.",
  "Podaj wartość wody lub makroskładników większą od 0.":
    "Enter a water or macronutrient value greater than 0.",
  "Podaj identyfikator wpisu do usunięcia.": "Provide an entry ID to delete.",
  "Nieprawidłowy identyfikator wpisu.": "Invalid entry ID.",
  "Sprawdź poprawność żądania usunięcia wpisu.":
    "Please check the delete entry request.",
  "Nie znaleziono wpisu do usunięcia.": "Entry to delete was not found.",

  // Schedule
  "Dzień tygodnia musi być liczbą całkowitą.":
    "Day of week must be a whole number.",
  "Dzień tygodnia musi być liczbą od 0 do 6.":
    "Day of week must be a number from 0 to 6.",
  "Dzień tygodnia musi mieścić się w zakresie 0–6.":
    "Day of week must be between 0 and 6.",
  "Każdy dzień tygodnia (0–6) może wystąpić w planie tylko raz.":
    "Each day of the week (0–6) can appear in the schedule only once.",
  "Podaj co najmniej jeden dzień planu do zapisania.":
    "Provide at least one schedule day to save.",
  "Plan tygodnia może zawierać maksymalnie 7 dni.":
    "A weekly schedule can contain at most 7 days.",
  "Wybierz inny dzień docelowy w tym tygodniu.":
    "Choose a different target day this week.",
  "Nie znaleziono wskazanych dni w planie tygodnia.":
    "The specified days were not found in the weekly schedule.",
  "Możesz przesunąć wyłącznie dzień zaplanowany jako treningowy.":
    "You can only reschedule a day planned as a training day.",
  "Wybrany dzień ma już zaplanowany trening. Wybierz dzień odpoczynku lub regeneracji.":
    "The selected day already has a workout scheduled. Choose a rest or recovery day.",

  // Web Push
  "Brak adresu endpoint subskrypcji.": "Missing subscription endpoint URL.",
  "Nieprawidłowy adres subskrypcji Web Push.":
    "Invalid Web Push subscription URL.",
  "Endpoint Web Push musi używać protokołu HTTPS.":
    "Web Push endpoint must use HTTPS.",
  "Brak klucza p256dh.": "Missing p256dh key.",
  "Brak klucza auth.": "Missing auth key.",
  "Nieprawidłowe dane subskrypcji powiadomień.":
    "Invalid push notification subscription data.",
  "Ten punkt końcowy powiadomień jest przypisany do innego konta.":
    "This push notification endpoint is already assigned to another account.",
  "Nie znaleziono wskazanej subskrypcji powiadomień.":
    "The specified notification subscription was not found.",
  "Nie masz uprawnień do usunięcia tej subskrypcji powiadomień.":
    "You do not have permission to delete this notification subscription.",
  "Najpierw włącz łagodne przypomnienia na tym urządzeniu.":
    "Enable gentle reminders on this device first.",
  "Powiadomienia Web Push nie są jeszcze skonfigurowane na serwerze (brak kluczy VAPID).":
    "Web Push notifications are not configured on the server yet (missing VAPID keys).",
  "Brak prawidłowej autoryzacji harmonogramu powiadomień.":
    "Invalid notification dispatch authorization.",
};

/**
 * Deterministically translates an exact Polish error/Zod message into English
 * when `locale === "en"`, leaving Polish and unknown strings untouched.
 */
export function localizeErrorMessage(message: string, locale: Locale): string {
  if (locale === "pl") {
    return message;
  }
  return PL_TO_EN_ERRORS[message] ?? message;
}

/**
 * Translates every message inside `fieldErrors` while keeping field keys invariant.
 */
export function localizeFieldErrors(
  fieldErrors: Record<string, string[]> | undefined,
  locale: Locale
): Record<string, string[]> | undefined {
  if (!fieldErrors) {
    return undefined;
  }
  if (locale === "pl") {
    return fieldErrors;
  }
  const localized: Record<string, string[]> = {};
  for (const [key, messages] of Object.entries(fieldErrors)) {
    localized[key] = messages.map((msg) => localizeErrorMessage(msg, locale));
  }
  return localized;
}
