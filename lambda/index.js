const Alexa = require('ask-sdk-core');
const yts = require('yt-search');
const ytdl = require('@distube/ytdl-core');

const LaunchRequestHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'LaunchRequest';
    },
    handle(handlerInput) {
        const speakOutput = 'Welcome to My Tube. Say play, followed by the song or video name.';
        return handlerInput.responseBuilder
            .speak(speakOutput)
            .reprompt(speakOutput)
            .getResponse();
    }
};

const PlayVideoIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && Alexa.getIntentName(handlerInput.requestEnvelope) === 'PlayVideoIntent';
    },
    async handle(handlerInput) {
        const query = Alexa.getSlotValue(handlerInput.requestEnvelope, 'query');

        if (!query) {
            return handlerInput.responseBuilder
                .speak('Please tell me what you want to play.')
                .reprompt('What would you like to play?')
                .getResponse();
        }

        try {
            const searchResults = await yts(query);
            const video = searchResults.videos[0];

            if (!video) {
                return handlerInput.responseBuilder
                    .speak(`I could not find any YouTube results for ${query}.`)
                    .getResponse();
            }

            const info = await ytdl.getInfo(video.url);
            const audioFormats = ytdl.filterFormats(info.formats, 'audioonly');
            const format = audioFormats.find(f => f.container === 'mp4' || f.container === 'm4a') || audioFormats[0];

            if (!format || !format.url) {
                return handlerInput.responseBuilder
                    .speak(`Sorry, I could not extract an audio stream for ${video.title}.`)
                    .getResponse();
            }

            return handlerInput.responseBuilder
                .speak(`Playing ${video.title}`)
                .addAudioPlayerPlayDirective('REPLACE_ALL', format.url, video.videoId, 0, null)
                .getResponse();

        } catch (error) {
            console.error('Playback Error:', error);
            return handlerInput.responseBuilder
                .speak('Sorry, YouTube blocked the request or there was a playback error. Please try again.')
                .getResponse();
        }
    }
};

const PauseAndStopIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && (Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.PauseIntent'
                || Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.CancelIntent'
                || Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.StopIntent');
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder
            .addAudioPlayerStopDirective()
            .getResponse();
    }
};

const ResumeIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.ResumeIntent';
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder
            .speak('Please ask me to play the track again to restart playback.')
            .getResponse();
    }
};

const AudioPlayerEventHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope).startsWith('AudioPlayer.');
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder.getResponse();
    }
};

const SessionEndedRequestHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'SessionEndedRequest';
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder.getResponse();
    }
};

const ErrorHandler = {
    canHandle() {
        return true;
    },
    handle(handlerInput, error) {
        console.error('Unhandled Error:', error);
        return handlerInput.responseBuilder
            .speak('Sorry, I had trouble doing what you asked. Please try again.')
            .getResponse();
    }
};

exports.handler = Alexa.SkillBuilders.custom()
    .addRequestHandlers(
        LaunchRequestHandler,
        PlayVideoIntentHandler,
        PauseAndStopIntentHandler,
        ResumeIntentHandler,
        AudioPlayerEventHandler,
        SessionEndedRequestHandler
    )
    .addErrorHandlers(ErrorHandler)
    .lambda();
